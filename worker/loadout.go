package main

// What may fly and what may stand on a board. Everything is open to everybody
// from the first start, so nothing here looks at a career. The worker only makes
// sure that a thing exists before other pilots get to see it.

// The last number of each part of a loadout: primary, secondary and special
// weapon, the two perks, fighter and paint. tools/check-worker.cjs holds them
// against the lists of the game.
var last = [7]int{15, 15, 7, 1, 1, 3, 7}

// fit brings every part of a loadout into its range.
func fit(l [7]int) [7]int {
	for i, m := range last {
		l[i] = max(0, min(l[i], m))
	}
	return l
}

type finish struct {
	Score   int  `json:"score"`
	Cleared bool `json:"cleared"`
	Ship    int  `json:"ship"`
	Gun     int  `json:"gun"`
	Aux     int  `json:"aux"`
}

func (f finish) valid() bool {
	l := [7]int{f.Gun, f.Aux, 0, 0, 0, f.Ship, 0}
	return f.Score > 0 && f.Score <= 999999999 && l == fit(l)
}

type category struct {
	Stage      int     `json:"stage"`
	Difficulty int     `json:"difficulty"`
	Size       int     `json:"size"`
	Season     int     `json:"season"`
	Result     *finish `json:"result,omitempty"`
}

// board answers the number of a board, or false where there is none.
//
// Season one holds the scores of the first rules: boards 0 to 119, which
// nothing writes to any more. Season two starts at board 1000, with the
// remixes as a fourth difficulty and the endless front as stage ten.
func (q category) board() (int, bool) {
	if q.Stage < 0 || q.Difficulty < 0 || q.Size < 1 || q.Size > 4 {
		return 0, false
	}
	switch q.Season {
	case 1:
		return (q.Stage*3+q.Difficulty)*4 + q.Size - 1, q.Stage < 10 && q.Difficulty < 3 && q.Result == nil
	case 2:
		return 1000 + (q.Stage*4+q.Difficulty)*4 + q.Size - 1, q.Stage <= 10 && q.Difficulty <= 3 && (q.Stage < 10 || q.Difficulty == 1)
	}
	return 0, false
}
