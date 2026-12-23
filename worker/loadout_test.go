package main

import (
	"encoding/json"
	"fmt"
	"os"
	"testing"
)

func wants(id string, l [7]int) string {
	list, _ := json.Marshal(l)
	return fmt.Sprintf(`{"id":"%s","load":%s,"build":1,"x":-1,"y":-1}`, id, list)
}

// Members and guests alike take off with whatever they chose, also in a room
// that has never seen them before.
func TestEverythingFlies(t *testing.T) {
	for part, m := range last {
		for v := 0; v <= m; v++ {
			for _, who := range [][2]string{{"p1", ""}, {"", "g1"}} {
				want := last
				want[part] = v
				st := roomState{Born: 0}
				if !st.accept(who[0], who[1], wants(idA, want), 9000) {
					t.Fatal("nobody was seated", who, want)
				}
				seat := 0
				for st.Slots[seat] == nil {
					seat++
				}
				if got := st.Slots[seat].Load; got != want {
					t.Fatalf("%v wants %v and gets %v", who, want, got)
				}
			}
		}
	}
}

func TestLoadoutsStayInRange(t *testing.T) {
	st := roomState{Born: 0}
	st.accept("p1", "", wants(idA, [7]int{16, 99, 8, 2, 1 << 30, 4, 8}), 9000)
	st.accept("", "g1", wants(idB, [7]int{-1, -99, -1, -1, -1 << 30, -1, -1}), 9000)
	if a, b := st.Slots[1].Load, st.Slots[2].Load; a != last || b != [7]int{} {
		t.Fatal(a, b)
	}
	// Seven whole numbers, nothing else.
	for _, load := range []string{`["a",0,0,0,0,0,0]`, `[1.5,0,0,0,0,0,0]`, `{"0":1}`, `"15"`} {
		if st.accept("p2", "", `{"id":"`+idC+`","load":`+load+`}`, 9000) {
			t.Fatal("seated with", load)
		}
	}
}

func TestScoresAreChecked(t *testing.T) {
	for ship := -1; ship <= 4; ship++ {
		for gun := -1; gun <= 16; gun++ {
			for aux := -1; aux <= 16; aux++ {
				known := ship >= 0 && ship < 4 && gun >= 0 && gun < 16 && aux >= 0 && aux < 16
				if f := (finish{Score: 1, Ship: ship, Gun: gun, Aux: aux}); f.valid() != known {
					t.Fatal(f)
				}
			}
		}
	}
	for score, good := range map[int]bool{-1: false, 0: false, 1: true, 999999999: true, 1000000000: false} {
		if (finish{Score: score}).valid() != good {
			t.Fatal(score)
		}
	}
}

func TestBoards(t *testing.T) {
	seen := map[int]category{}
	count := map[int]int{}
	for season := -1; season <= 4; season++ {
		for stage := -1; stage <= 12; stage++ {
			for difficulty := -1; difficulty <= 5; difficulty++ {
				for size := -1; size <= 6; size++ {
					q := category{Stage: stage, Difficulty: difficulty, Size: size, Season: season}
					n, ok := q.board()
					if !ok {
						continue
					}
					if other, twice := seen[n]; twice {
						t.Fatal(other, "and", q, "share board", n)
					}
					seen[n] = q
					count[season]++
					q.Result = &finish{Score: 1}
					if _, open := q.board(); open != (season == 2) {
						t.Fatal("a score for", q, open)
					}
				}
			}
		}
	}
	// Four squadron sizes each: ten stages with three difficulties, then ten
	// stages with four and the endless front.
	if len(count) != 2 || count[1] != 120 || count[2] != 164 {
		t.Fatal(count)
	}
	for n, q := range seen {
		if (q.Season == 1) != (n < 120) || (q.Season == 2) != (n >= 1000) {
			t.Fatal(n, q)
		}
	}
}

// Runs on the cases tools/check-worker.cjs writes from the game's own lists.
func TestSameAsTheGame(t *testing.T) {
	file := os.Getenv("AERVOLTIS_CASES")
	if file == "" {
		t.Skip("run by tools/check-worker.cjs")
	}
	data, err := os.ReadFile(file)
	if err != nil {
		t.Fatal(err)
	}
	var game struct {
		Last  [7]int `json:"last"`
		Cases []struct {
			Want [7]int `json:"want"`
			May  [7]int `json:"may"`
		} `json:"cases"`
	}
	if err := json.Unmarshal(data, &game); err != nil || len(game.Cases) < 1000 {
		t.Fatal("cases", len(game.Cases), err)
	}
	if last != game.Last {
		t.Fatalf("the worker ends at %v, the game at %v", last, game.Last)
	}
	for _, c := range game.Cases {
		if got := fit(c.Want); got != c.May {
			t.Fatalf("%v may fly %v, the game says %v", c.Want, got, c.May)
		}
	}
	t.Log(len(game.Cases), "cases")
}
