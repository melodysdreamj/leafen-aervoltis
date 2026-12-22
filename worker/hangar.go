package main

import (
	"encoding/json"
	"strings"
)

// What a career has opened, by the same rules as ui/career.js. The worker
// checks with it that a locked weapon never flies in a squadron and never
// stands on a board. tools/check-worker.cjs compares the two rule by rule.

type career struct {
	XP int    `json:"xp"`
	W  []int  `json:"w"`
	M  []int  `json:"m"`
	B  []int  `json:"b"`
	KG []int  `json:"kg"`
	KS []int  `json:"ks"`
	C  []int  `json:"c"`
	P  string `json:"p"`
	F  string `json:"f"`
	T  string `json:"t"`
}

const (
	kindGun = iota
	kindSub
	kindUlt
	kindShip
	kindPaint
)

// Everybody starts with these, as bits.
var starters = [5]int{0b111, 0b111, 1, 1, 1}

// The feats that open special things.
var specials = []struct {
	kind, index int
	what        string
	least       int
}{
	{kindShip, 1, "stages", 2},
	{kindShip, 3, "rank", 12},
	{kindShip, 2, "medals", 9},
	{kindGun, 12, "ground", 60},
	{kindGun, 14, "fusions", 12},
	{kindSub, 10, "mids", 15},
	{kindSub, 5, "grazes", 900},
	{kindUlt, 6, "bosses", 25},
	{kindUlt, 7, "stages", 10},
	{kindPaint, 1, "medals", 3},
	{kindPaint, 2, "pairs", 10},
	{kindPaint, 3, "skill", 5},
	{kindPaint, 4, "fusions", 30},
	{kindPaint, 5, "aces", 5},
	{kindPaint, 6, "remixes", 5},
	{kindPaint, 7, "medals", 30},
}

var counters = []string{"kills", "ground", "elites", "mids", "bosses", "grazes", "rings", "ults"}
var milestones = map[string][]int{
	"pairs":   {5, 10, 20, 35, 50, 75, 100, 150, 200, 256},
	"fusions": {5, 10, 20, 30, 45, 60},
	"sets":    {3, 8, 16, 24},
}

const (
	milestoneXP = 150
	medalXP     = 45
	practice    = 3
)

func rankCost(n int) int {
	if n == 0 {
		return 60
	}
	return min(700, 120+14*n)
}

func at(list []int, i int) int {
	if i < len(list) {
		return list[i]
	}
	return 0
}

func bits(n int) (c int) {
	for ; n > 0; n &= n - 1 {
		c++
	}
	return c
}

func hexBits(s string) (c int) {
	for _, d := range s {
		c += bits(max(0, strings.IndexRune("0123456789abcdef", d)))
	}
	return c
}

// opened answers one set of bits for each kind of thing.
func (d *career) opened() [5]int {
	count := map[string]int{"pairs": hexBits(d.P), "fusions": hexBits(d.F), "sets": hexBits(d.T)}
	for i, name := range counters {
		count[name] = at(d.C, i)
	}
	front := true
	for i := range 10 {
		won, medals := at(d.W, i), at(d.M, i)
		if front = front && won > 0; front {
			count["stages"]++
		}
		count["medals"] += bits(medals & 7)
		count["skill"] += medals >> 2 & 1
		count["aces"] += won >> 2 & 1
		count["remixes"] += won >> 3 & 1
	}
	xp := d.XP + count["medals"]*medalXP
	for name, steps := range milestones {
		for _, n := range steps {
			if count[name] >= n {
				xp += milestoneXP
			}
		}
	}
	for count["rank"] < 60 && xp >= rankCost(count["rank"]) {
		xp -= rankCost(count["rank"])
		count["rank"]++
	}
	open := starters
	// Blueprints hold everything that no feat opens.
	special := [5]int{}
	for _, q := range specials {
		special[q.kind] |= 1 << q.index
		if count[q.what] >= q.least {
			open[q.kind] |= 1 << q.index
		}
	}
	for kind := kindGun; kind <= kindUlt; kind++ {
		open[kind] |= at(d.B, kind) &^ special[kind]
	}
	return open
}

// fit keeps of a loadout what is open. Anything else falls back to a starter.
func (d *career) fit(l [7]int) [7]int {
	open := d.opened()
	for i, slot := range [5]int{0, 1, 2, 5, 6} {
		if open[i]>>l[slot]&1 == 0 {
			l[slot] = 0
		}
	}
	if at(d.KG, l[0]) < practice {
		l[3] = 0
	}
	if at(d.KS, l[1]) < practice {
		l[4] = 0
	}
	return l
}

func readCareer(doc string) *career {
	d := &career{}
	if doc != "" && json.Unmarshal([]byte(doc), d) != nil {
		return &career{}
	}
	return d
}
