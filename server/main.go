package main

import (
	"encoding/json"
	"log"
	"net/http"
)

func main() {
	session := NewSessionManager()
	hub := NewHub(session)
	claude := NewClaudeClient()

	// WebSocket endpoint
	http.HandleFunc("/ws", hub.ServeWS)

	// POST /api/climb — receive a climb, style it, broadcast
	http.HandleFunc("/api/climb", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}

		var climb ClimbData
		if err := json.NewDecoder(r.Body).Decode(&climb); err != nil {
			http.Error(w, "invalid json: "+err.Error(), http.StatusBadRequest)
			return
		}

		// Generate style via Claude
		style, err := claude.GenerateStyle(climb)
		if err != nil {
			log.Printf("style generation error (using fallback): %v", err)
			// fallback is already returned by GenerateStyle
		}

		styled := StyledClimb{
			Grade:     climb.Grade,
			Duration:  climb.Duration,
			Accel:     climb.Accel,
			HeartRate: climb.HeartRate,
			Style:     style,
		}

		// Store in session (assigns ID and index)
		styled = session.AddClimb(styled)

		// Broadcast to all WS clients
		hub.Broadcast(WSMessage{
			Type:    "climb_styled",
			Payload: styled,
		})

		log.Printf("climb %s added: %s (%d effects)", styled.ID, styled.Grade, len(styled.Style.Effects))

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(styled)
	})

	// POST /api/session/reset
	http.HandleFunc("/api/session/reset", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}

		session.Reset()
		hub.Broadcast(WSMessage{Type: "session_reset"})
		log.Println("session reset via api")

		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"ok": true}`))
	})

	// Static files — serve frontend from parent directory
	fs := http.FileServer(http.Dir(".."))
	http.Handle("/", fs)

	log.Println("climb-canvas server starting on :8080")
	log.Println("  canvas:  http://localhost:8080")
	log.Println("  ws:      ws://localhost:8080/ws")
	log.Println("  api:     POST http://localhost:8080/api/climb")

	if err := http.ListenAndServe(":8080", nil); err != nil {
		log.Fatal(err)
	}
}
