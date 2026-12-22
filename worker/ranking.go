//go:build wasip1

package main

import "encoding/json"

type finish struct {
	Score   int  `json:"score"`
	Cleared bool `json:"cleared"`
	Ship    int  `json:"ship"`
	Gun     int  `json:"gun"`
	Aux     int  `json:"aux"`
}

type category struct {
	Stage      int     `json:"stage"`
	Difficulty int     `json:"difficulty"`
	Size       int     `json:"size"`
	Season     int     `json:"season"`
	Result     *finish `json:"result,omitempty"`
}

// An authenticated pilot holds one best per category. For a squadron,
// the flight leader owns the score and only their loadout is recorded.
// Combat is simulated on the leader's device. These are friendly rankings.
//
// Season one holds the scores of the first rules: boards 0 to 119, which
// nothing writes to any more. Season two starts at board 1000, with the
// remixes as a fourth difficulty and the endless front as stage ten.
//
//go:wasmexport ranking
func ranking() int32 {
	t := readTold()
	if t.Person == nil || t.Person.ID == "" {
		return fail("Members only")
	}
	var q category
	if json.Unmarshal(t.Input, &q) != nil || q.Season < 1 || q.Season > 2 ||
		q.Stage < 0 || q.Difficulty < 0 || q.Size < 1 || q.Size > 4 {
		return fail("Invalid board")
	}
	board := 0
	if q.Season == 1 {
		if q.Stage >= 10 || q.Difficulty >= 3 || q.Result != nil {
			return fail("Invalid board")
		}
		board = (q.Stage*3+q.Difficulty)*4 + q.Size - 1
	} else {
		if q.Stage > 10 || q.Difficulty > 3 || (q.Stage == 10 && q.Difficulty != 1) {
			return fail("Invalid board")
		}
		board = 1000 + (q.Stage*4+q.Difficulty)*4 + q.Size - 1
	}
	account := t.Person.ID
	if f := q.Result; f != nil {
		if f.Score <= 0 || f.Score > 999999999 || f.Ship < 0 || f.Ship >= 4 || f.Gun < 0 || f.Gun >= 16 || f.Aux < 0 || f.Aux >= 16 {
			return fail("Invalid score")
		}
		// A board only shows what the pilot's own career has opened.
		book, err := openLogbook(account)
		if err != nil {
			return fail("Career unavailable")
		}
		open := readCareer(book.Doc).opened()
		if open[kindShip]>>f.Ship&1 == 0 || open[kindGun]>>f.Gun&1 == 0 || open[kindSub]>>f.Aux&1 == 0 {
			return fail("Locked loadout")
		}
		if exec("INSERT INTO pilots(account) VALUES(?) ON CONFLICT(account) DO NOTHING", account) != nil {
			return fail("Pilot unavailable")
		}
		won := 0
		if f.Cleared {
			won = 1
		}
		// The comparison is atomic, including when a client retries after a timeout.
		err = exec(`INSERT INTO records(board,callsign,score,cleared,ship,primary_id,support_id)
 VALUES(?,(SELECT callsign FROM pilots WHERE account=?),?,?,?,?,?)
 ON CONFLICT(board,callsign) DO UPDATE SET
 score=excluded.score,cleared=excluded.cleared,ship=excluded.ship,
 primary_id=excluded.primary_id,support_id=excluded.support_id
 WHERE excluded.score>records.score OR
 (excluded.score=records.score AND excluded.cleared>records.cleared)`,
			board, account, f.Score, won, f.Ship, f.Gun, f.Aux)
		if err != nil {
			return fail("Score unavailable")
		}
	}
	// Equal scores tie. The personal record stays visible outside the top ten.
	result, err := rows(`WITH ranked AS (
 SELECT callsign,score,cleared,ship,primary_id,support_id,
 rank() OVER (ORDER BY score DESC) AS place,
 row_number() OVER (ORDER BY score DESC,callsign) AS pos,
 callsign IS (SELECT callsign FROM pilots WHERE account=?) AS mine
 FROM records WHERE board=?
 )
 SELECT place,callsign,score,cleared,ship,primary_id,support_id,mine
 FROM ranked WHERE pos<=10 OR mine=1 ORDER BY pos`, account, board)
	if err != nil {
		return fail("Board unavailable")
	}
	if result == nil {
		result = [][]json.RawMessage{}
	}
	return output(result)
}
