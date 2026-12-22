package main

import (
	"encoding/json"
	"strings"
)

// A squadron's room, without the server around it, so that it can be tested.
//
// The server lets one run of the room ask 36,000 things and last an hour.
// Then it ends the run, waits five seconds and starts a new one that
// remembers nothing. So the room keeps a steady beat, counts what it asks and
// ends itself while nobody is flying. What was in the room comes back with
// the screens: each one names the seat it had.
const (
	onGround = 0
	inFlight = 1
	atChoice = 2 // the fight stands still while everyone picks a module

	groundCalls = 15000 // leaves ten minutes of flight
	flightCalls = 26000 // leaves almost five minutes to the next choice
	groundAge   = 35 * 60_000
	flightAge   = 48 * 60_000
	landing     = 1500 // the results reach everyone first
	gathering   = 2500 // seats named by their pilots come before newcomers
	batch       = 64   // most messages in one answer
)

// beat is the time between two rounds in milliseconds.
func beat(phase int) int64 {
	switch phase {
	case inFlight:
		return 60
	case atChoice:
		return 120
	}
	return 200
}

// Slot zero is the flight leader. Only that authenticated member may publish
// simulation frames. Everyone else can supply only their own flight controls.
type pilot struct {
	ID    string `json:"id"`
	Load  [7]int `json:"load"`
	Pool  string `json:"pool,omitempty"`
	Pick  int    `json:"pick"`
	Build int    `json:"build"`
	Ready bool   `json:"ready"`
	Keys  int    `json:"keys"`
	X     int    `json:"x"`
	Y     int    `json:"y"`
	Ult   int    `json:"ult"`
	Host  bool   `json:"host,omitempty"`
	Bye   bool   `json:"bye,omitempty"`
	Seat  int    `json:"seat,omitempty"`
	Phase int    `json:"phase,omitempty"`
	Frame string `json:"frame,omitempty"`
	owner string
	seen  int64
}
type roomState struct {
	Slots [4]*pilot `json:"slots"`
	Frame string    `json:"frame,omitempty"`
	// Born tells the screens one run from the next, Calls how much of its
	// budget it has used, and Rest that it ends itself now.
	Born  int64 `json:"born"`
	Calls int   `json:"calls"`
	Rest  bool  `json:"rest,omitempty"`

	phase   int
	since   int64
	fresh   bool
	cleared map[string]clearance
	// career reads what a member may fly; nil where there is no server.
	career func(person string, want [7]int) ([7]int, bool)
}

// clearance is what a member asked to fly and what their career allows.
type clearance struct {
	want, may [7]int
	at        int64
}

// clear keeps a member's locked weapons on the ground. A blueprint chosen a
// moment ago may still be on its way to the career, so a refusal is looked
// at again soon. Guests have no career here; their screen keeps to its own.
func (st *roomState) clear(person string, want [7]int, now int64) [7]int {
	v, known := st.cleared[person]
	if !known || v.want != want || (v.may != want && now-v.at > 1500) {
		v = clearance{want: want, may: want, at: now}
		if st.career != nil {
			st.Calls++
			if may, ok := st.career(person, want); ok {
				v.may = may
			}
		}
		if st.cleared == nil {
			st.cleared = map[string]clearance{}
		}
		st.cleared[person] = v
	}
	return v.may
}

// accept takes one message and says whether the others should hear of it now.
func (st *roomState) accept(person, guest, raw string, now int64) bool {
	var p pilot
	if len(raw) > 50000 || json.Unmarshal([]byte(raw), &p) != nil || len(p.ID) != 16 || strings.Trim(p.ID, "0123456789abcdef") != "" ||
		len(p.Pool) > 18 || strings.Trim(p.Pool, "0123456789abcdef") != "" {
		return false
	}
	if guest != "" {
		p.owner = "g" + guest
		p.Host = false
	} else if person != "" {
		p.owner = "m" + person
	} else {
		return false
	}
	seat := -1
	for i, v := range st.Slots {
		if v == nil {
			continue
		}
		if v.owner == p.owner {
			if v.ID != p.ID {
				return false
			}
			seat = i
		} else if v.ID == p.ID {
			return false
		}
	}
	if p.Bye {
		if seat < 0 {
			return false
		}
		st.empty(seat, now)
		return true
	}
	if seat < 0 {
		seat = st.place(&p, now)
	}
	if seat < 0 {
		return false
	}
	old := st.Slots[seat]
	news := old == nil || old.Ready != p.Ready || old.Build != p.Build || old.Pool != p.Pool
	if seat == 0 {
		if len(p.Frame) > 0 {
			news = news || p.Frame != st.Frame
			st.Frame = p.Frame
		}
		st.enter(max(onGround, min(p.Phase, atChoice)), now)
	}
	p.Frame, p.Seat, p.Phase = "", 0, 0
	p.seen = now
	for i, m := range []int{15, 15, 7, 1, 1, 3, 7} {
		p.Load[i] = max(0, min(p.Load[i], m))
	}
	if person != "" && guest == "" {
		p.Load = st.clear(person, p.Load, now)
	}
	news = news || old.Load != p.Load
	p.X = max(-1, min(480, p.X))
	p.Y = max(-1, min(720, p.Y))
	p.Pick = max(0, min(1<<20, p.Pick))
	p.Build = max(0, min(1<<20, p.Build))
	st.Slots[seat] = &p
	return news
}

// place finds the seat of someone who has none in this run. The run may have
// started over in the middle of a flight: whoever names a seat had it.
func (st *roomState) place(p *pilot, now int64) int {
	if p.Host {
		if st.Slots[0] != nil {
			return -1
		}
		st.fresh = p.Seat == 0
		return 0
	}
	if want := p.Seat - 1; want > 0 && want < 4 && st.Slots[want] == nil {
		return want
	}
	if !st.fresh && now-st.Born < gathering {
		return -1
	}
	for i := 1; i < 4; i++ {
		if st.Slots[i] == nil {
			return i
		}
	}
	return -1
}

func (st *roomState) empty(seat int, now int64) {
	st.Slots[seat] = nil
	if seat == 0 {
		st.Frame = ""
		st.enter(onGround, now)
	}
}

func (st *roomState) enter(phase int, now int64) {
	if phase != st.phase {
		st.phase, st.since = phase, now
	}
}

// lost clears the seats of those who fell silent.
func (st *roomState) lost(now int64) bool {
	any := false
	for i, p := range st.Slots {
		if p != nil && now-p.seen > 9500 {
			st.empty(i, now)
			any = true
		}
	}
	return any
}

// tired says that this run should end now, before the server ends it: on the
// ground, or on the endless front while a choice is open. Never in a fight.
func (st *roomState) tired(now int64) bool {
	age := now - st.Born
	switch st.phase {
	case onGround:
		return now-st.since > landing && (st.Calls > groundCalls || age > groundAge)
	case atChoice:
		return st.Calls > flightCalls || age > flightAge
	}
	return false
}
