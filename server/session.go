package main

import (
	"fmt"
	"sync"
)

// SessionManager holds accumulated climbs in memory.
// No persistence — restart = fresh session.
type SessionManager struct {
	mu     sync.RWMutex
	climbs []StyledClimb
	nextID int
}

func NewSessionManager() *SessionManager {
	return &SessionManager{
		climbs: make([]StyledClimb, 0),
	}
}

// AddClimb stores a styled climb and returns it with assigned ID/index.
func (s *SessionManager) AddClimb(climb StyledClimb) StyledClimb {
	s.mu.Lock()
	defer s.mu.Unlock()

	climb.Index = len(s.climbs)
	climb.ID = fmt.Sprintf("climb-%03d", s.nextID)
	s.nextID++

	s.climbs = append(s.climbs, climb)
	return climb
}

// GetAll returns a copy of all climbs.
func (s *SessionManager) GetAll() []StyledClimb {
	s.mu.RLock()
	defer s.mu.RUnlock()

	out := make([]StyledClimb, len(s.climbs))
	copy(out, s.climbs)
	return out
}

// Reset clears all climbs.
func (s *SessionManager) Reset() {
	s.mu.Lock()
	defer s.mu.Unlock()

	s.climbs = make([]StyledClimb, 0)
	s.nextID = 0
}
