package main

import (
	"encoding/json"
	"os"
	"testing"
)

// Runs on the cases tools/check-worker.cjs writes from the game's own rules.
func TestSameAsTheGame(t *testing.T) {
	file := os.Getenv("AERVOLTIS_CASES")
	if file == "" {
		t.Skip("run by tools/check-worker.cjs")
	}
	data, err := os.ReadFile(file)
	if err != nil {
		t.Fatal(err)
	}
	var cases []struct {
		Doc  string `json:"doc"`
		Want [7]int `json:"want"`
		May  [7]int `json:"may"`
		Open [5]int `json:"open"`
	}
	if err := json.Unmarshal(data, &cases); err != nil || len(cases) < 1000 {
		t.Fatal("cases", len(cases), err)
	}
	for i, c := range cases {
		d := readCareer(c.Doc)
		if got := d.opened(); got != c.Open {
			t.Fatalf("case %d: open %b, the game says %b\n%s", i, got, c.Open, c.Doc)
		}
		if got := d.fit(c.Want); got != c.May {
			t.Fatalf("case %d: %v may fly %v, the game says %v\n%s", i, c.Want, got, c.May, c.Doc)
		}
	}
	t.Log(len(cases), "cases")
}
