//go:build wasip1

package main

import (
	"encoding/json"
	"errors"
	"time"
)

func main() {}

//go:wasmimport extism:host/env free
func free(offset uint64)

// roomAsk asks like ask in host.go and then gives the memory of the question
// and the answer back. A flight sends big frames many times a second; without
// this a long run would grow and slow down.
func roomAsk(host func(uint64) uint64, request, answer any) error {
	payload, err := json.Marshal(request)
	if err != nil {
		return err
	}
	question := store(payload)
	reply := host(question)
	data := load(reply)
	free(reply)
	free(question)
	refused := struct {
		Error string `json:"error"`
	}{}
	if json.Unmarshal(data, &refused) == nil && refused.Error != "" {
		return errors.New(refused.Error)
	}
	return json.Unmarshal(data, answer)
}

// The loop of a room: one steady beat. Each round reads everything that
// waits and tells everyone at most once. Between two rounds the worker
// sleeps by itself, which asks nothing of the server.
//
//go:wasmexport squad
func squad() int32 {
	if readTold().Room == "" {
		return output(false)
	}
	now := time.Now().UnixMilli()
	st := roomState{Born: now, since: now}
	st.career = func(person string, want [7]int) ([7]int, bool) {
		book, err := openLogbook(person)
		if err != nil {
			return want, false
		}
		return readCareer(book.Doc).fit(want), true
	}
	last, next := int64(0), now
	for {
		// On the ground the first message starts a round.
		wait, news := 0, false
		if st.phase == onGround {
			wait = 350
		}
		for {
			heard := roomHeard{}
			err := roomAsk(leafenRoomNext, map[string]any{"waitMs": wait}, &heard)
			st.Calls++
			if err != nil || heard.Stop {
				return output(true)
			}
			now = time.Now().UnixMilli()
			for i, s := range heard.Messages {
				if i < len(heard.Senders) && st.accept(heard.Senders[i].Person, heard.Senders[i].Guest, s, now) {
					news = true
				}
			}
			if len(heard.Messages) < batch {
				break
			}
			wait = 0
		}
		if st.lost(now) {
			news = true
		}
		st.Rest = st.tired(now)
		if news || st.Rest || st.phase != onGround || now-last >= 1200 {
			st.Calls++
			data, _ := json.Marshal(st)
			if roomAsk(leafenRoomSend, map[string]any{"message": string(data)}, &struct{}{}) != nil {
				return output(false)
			}
			last = now
			if st.phase != onGround {
				st.Frame = ""
			}
		}
		if st.Rest {
			return output(true)
		}
		next = max(next+beat(st.phase), now)
		time.Sleep(time.Duration(next-now) * time.Millisecond)
	}
}
