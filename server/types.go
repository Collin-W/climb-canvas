package main

// AccelPoint matches JS accel data shape
type AccelPoint struct {
	X float64 `json:"x"`
	Y float64 `json:"y"`
	Z float64 `json:"z"`
	T float64 `json:"t"`
}

// HRSample matches JS heartRate data shape
type HRSample struct {
	BPM int     `json:"bpm"`
	T   float64 `json:"t"`
}

// EffectConfig matches JS style.effects[] entries
type EffectConfig struct {
	Type   string         `json:"type"`
	Params map[string]any `json:"params"`
}

// StyleConfig matches JS climb.style shape
type StyleConfig struct {
	Effects   []EffectConfig `json:"effects"`
	BaseWidth float64        `json:"baseWidth"`
	Opacity   float64        `json:"opacity"`
}

// ClimbData is what the POST /api/climb body looks like
type ClimbData struct {
	Grade     string       `json:"grade"`
	Duration  float64      `json:"duration"`
	Accel     []AccelPoint `json:"accel"`
	HeartRate []HRSample   `json:"heartRate"`
}

// ClimbMetrics are computed from ClimbData for the Claude prompt
type ClimbMetrics struct {
	Grade      string  `json:"grade"`
	Duration   float64 `json:"duration"`
	PeakHR     int     `json:"peakHR"`
	AvgHR      int     `json:"avgHR"`
	AccelRange struct {
		X float64 `json:"x"`
		Y float64 `json:"y"`
		Z float64 `json:"z"`
	} `json:"accelRange"`
	PointCount int `json:"pointCount"`
}

// StyledClimb is a complete climb with style, ready for the canvas
type StyledClimb struct {
	ID        string    `json:"id"`
	Index     int       `json:"index"`
	Grade     string    `json:"grade"`
	Duration  float64   `json:"duration"`
	Accel     []AccelPoint `json:"accel"`
	HeartRate []HRSample   `json:"heartRate"`
	Style     StyleConfig  `json:"style"`
}

// WSMessage is the WebSocket message envelope
type WSMessage struct {
	Type    string `json:"type"`
	Payload any    `json:"payload,omitempty"`
}

// SessionStatePayload is sent on WS connect
type SessionStatePayload struct {
	Climbs []StyledClimb `json:"climbs"`
}
