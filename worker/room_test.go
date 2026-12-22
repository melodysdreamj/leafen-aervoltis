package main

import (
	"fmt"
	"testing"
)

func message(id string, host bool, seat, phase int) string {
	return fmt.Sprintf(`{"id":"%s","host":%v,"seat":%d,"phase":%d,"load":[0,0,0,0,0,0,0],"build":1,"x":-1,"y":-1,"frame":"f"}`, id, host, seat, phase)
}

const (
	idA = "aaaaaaaaaaaaaaaa"
	idB = "bbbbbbbbbbbbbbbb"
	idC = "cccccccccccccccc"
	idD = "dddddddddddddddd"
)

func seats(st *roomState) string {
	s := ""
	for _, p := range st.Slots {
		if p == nil {
			s += "."
		} else {
			s += p.ID[:1]
		}
	}
	return s
}

func TestNewRoomSeatsAtOnce(t *testing.T) {
	st := roomState{Born: 1000}
	st.accept("p1", "", message(idA, true, 0, 0), 1000)
	st.accept("", "g1", message(idB, false, 0, 0), 1010)
	st.accept("", "g2", message(idC, false, 0, 0), 1020)
	if got := seats(&st); got != "abc." {
		t.Fatal(got)
	}
	// A guest never leads, and nobody takes a seat that is held.
	st.accept("", "g3", message(idD, true, 0, 0), 1030)
	if got := seats(&st); got != "abcd" {
		t.Fatal(got)
	}
	if st.accept("p2", "", message("eeeeeeeeeeeeeeee", true, 0, 0), 1040) {
		t.Fatal("a fifth pilot was seated")
	}
}

func TestSeatsComeBackAfterARestart(t *testing.T) {
	st := roomState{Born: 5000}
	// The newcomer is first at the door, and the others come in any order.
	st.accept("", "g9", message(idD, false, 0, 0), 5001)
	st.accept("", "g2", message(idC, false, 3, 0), 5002)
	st.accept("p1", "", message(idA, true, 1, inFlight), 5003)
	st.accept("", "g9", message(idD, false, 0, 0), 5100)
	st.accept("", "g1", message(idB, false, 2, 0), 5200)
	if got := seats(&st); got != "abc." {
		t.Fatal(got)
	}
	st.accept("", "g9", message(idD, false, 0, 0), 5000+gathering)
	if got := seats(&st); got != "abcd" {
		t.Fatal(got)
	}
	// A seat in use is not given up to someone who names it.
	st.accept("", "g2", `{"id":"`+idC+`","bye":true}`, 9000)
	st.accept("", "g7", message("1111111111111111", false, 2, 0), 9001)
	if st.Slots[1].ID != idB || st.Slots[2].ID != "1111111111111111" {
		t.Fatal(seats(&st))
	}
}

func TestRunEndsOnlyWhenNobodyFights(t *testing.T) {
	st := roomState{Born: 0, Calls: 35000, phase: inFlight}
	if st.tired(59 * 60_000) {
		t.Fatal("ended in a fight")
	}
	st.enter(onGround, 100_000)
	if st.tired(100_000 + landing) {
		t.Fatal("ended before the results were out")
	}
	if !st.tired(100_001 + landing) {
		t.Fatal("did not end on the ground")
	}
	st = roomState{Calls: flightCalls - 1, phase: atChoice}
	if st.tired(1000) {
		t.Fatal("ended a choice with budget left")
	}
	st.Calls += 2
	if !st.tired(1000) {
		t.Fatal("did not end at a choice")
	}
}

// Ten minutes of flight after the latest rest on the ground, and four more
// minutes of the endless front to the next choice, stay inside the budget.
func TestBudgetFits(t *testing.T) {
	perMinute := func(phase int) int { return int(60_000/beat(phase)) * 2 }
	if n := groundCalls + 10*perMinute(inFlight); n > 35500 {
		t.Fatal(n)
	}
	if n := flightCalls + 4*perMinute(inFlight); n > 35500 {
		t.Fatal(n)
	}
}
