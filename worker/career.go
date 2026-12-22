//go:build wasip1

package main

import (
	"encoding/json"
	"strconv"
)

const careerLimit = 16 << 10

// logbook is a career as the screen reads it: the text of its document and
// how often it was written. An empty text is a pilot who never flew.
type logbook struct {
	Kept bool   `json:"kept"`
	Rev  int    `json:"rev"`
	Doc  string `json:"doc"`
}

func openLogbook(account string) (logbook, error) {
	book := logbook{}
	found, err := rows("SELECT rev,doc FROM careers WHERE account=?", account)
	if err != nil || len(found) == 0 {
		return book, err
	}
	if book.Rev, err = strconv.Atoi(string(found[0][0])); err != nil {
		return book, err
	}
	return book, json.Unmarshal(found[0][1], &book.Doc)
}

// The account always comes from the server, never from the screen.
//
//go:wasmexport careerread
func careerread() int32 {
	t := readTold()
	if t.Person == nil || t.Person.ID == "" {
		return fail("Members only")
	}
	book, err := openLogbook(t.Person.ID)
	if err != nil {
		return fail("Career unavailable")
	}
	book.Kept = true
	return output(book)
}

// Writes a career on top of the revision it was made from. When another
// device was faster, nothing is written and the current one is answered, for
// the screen to join the two and try again.
//
//go:wasmexport careersave
func careersave() int32 {
	t := readTold()
	if t.Person == nil || t.Person.ID == "" {
		return fail("Members only")
	}
	var q struct {
		Rev     int    `json:"rev"`
		Doc     string `json:"doc"`
		Spoiled bool   `json:"spoiled"`
	}
	var shape struct {
		V  int   `json:"v"`
		XP int   `json:"xp"`
		W  []int `json:"w"`
	}
	if json.Unmarshal(t.Input, &q) != nil || q.Rev < 0 || len(q.Doc) > careerLimit ||
		json.Unmarshal([]byte(q.Doc), &shape) != nil || shape.V < 1 || shape.XP < 0 || len(shape.W) != 10 {
		return fail("Invalid career")
	}
	account := t.Person.ID
	if exec("INSERT INTO careers(account) VALUES(?) ON CONFLICT(account) DO NOTHING", account) != nil {
		return fail("Career unavailable")
	}
	aside := 0
	if q.Spoiled {
		aside = 1
	}
	changed, err := change(`UPDATE careers SET rev=rev+1,
 spoiled=CASE WHEN ? THEN doc ELSE spoiled END,doc=? WHERE account=? AND rev=?`,
		aside, q.Doc, account, q.Rev)
	if err != nil {
		return fail("Career unavailable")
	}
	if changed == 1 {
		return output(logbook{Kept: true, Rev: q.Rev + 1})
	}
	book, err := openLogbook(account)
	if err != nil {
		return fail("Career unavailable")
	}
	return output(book)
}
