package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"math"
	"net/http"
	"os"
	"strings"
)

const claudeModel = "claude-haiku-4-5-20251001"

const systemPrompt = `You are an art director for a generative climbing art canvas. Given climb metrics, you output a JSON style configuration that determines how the climb is rendered as an abstract stroke.

Available geometric effects (applied to the path shape, order matters):
- midpoint-displacement: { depth: 2-6, roughness: 0.2-0.9 } — fractal subdivision. Put first if used.
- noise-displacement: { scale: 0.01-0.05, amplitude: 3-15 } — Perlin noise offset
- harmonic-oscillation: { layers: 1-4, baseAmplitude: 3-15, baseFrequency: 0.03-0.15 } — sinusoidal waves
- curl-spiral: { probability: 0.02-0.1, turns: 1-4, radiusBase: 8-25 } — spiral curls at random points
- fragmentation: { pieces: 3-8, gapSize: 0.01-0.05, scatter: 3-12 } — breaks path into pieces
- fractal-branch: { probability: 0.03-0.12, maxDepth: 2-4, angleDelta: 0.3-0.8, lengthDecay: 0.5-0.8 } — branching offshoots

Available additive effects (drawn on top):
- bloom-glow: { radius: 8-25, intensity: 0.3-0.9 } — soft glow
- echo-ghost: { count: 2-5, offsetRange: 3-10, opacityDecay: 0.2-0.4 } — ghost copies
- particle-emission: { density: 0.05-0.25, spread: 10-30, size: 1-3 } — particle spray
- gravity-drip: { probability: 0.05-0.15, maxLength: 20-60, width: 1-2.5 } — dripping tendrils

Rules:
- Use 2-4 geometric effects and 1-3 additive effects
- midpoint-displacement should be first if included
- Always include bloom-glow
- Higher grades (V5+) = more chaos, complexity, more effects
- High peak HR (160+) = bloom, particles, fragmentation
- Long duration (60s+) = harmonics, echo-ghost
- Low grades (V0-V2) = simpler, fewer effects, smoother
- Be creative — vary combos, don't repeat patterns
- baseWidth: 2-4, opacity: 0.7-0.95

Respond with ONLY valid JSON matching this shape:
{
  "effects": [{ "type": "effect-name", "params": { ... } }, ...],
  "baseWidth": number,
  "opacity": number
}`

type claudeRequest struct {
	Model     string          `json:"model"`
	MaxTokens int             `json:"max_tokens"`
	System    string          `json:"system"`
	Messages  []claudeMessage `json:"messages"`
}

type claudeMessage struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

type claudeResponse struct {
	Content []struct {
		Type string `json:"type"`
		Text string `json:"text"`
	} `json:"content"`
}

// ClaudeClient handles style generation via Claude API.
type ClaudeClient struct {
	apiKey string
}

func NewClaudeClient() *ClaudeClient {
	key := os.Getenv("ANTHROPIC_API_KEY")
	if key == "" {
		log.Println("WARNING: ANTHROPIC_API_KEY not set — will use fallback styles")
	}
	return &ClaudeClient{apiKey: key}
}

// ComputeMetrics derives metrics from raw climb data for the Claude prompt.
func ComputeMetrics(climb ClimbData) ClimbMetrics {
	m := ClimbMetrics{
		Grade:      climb.Grade,
		Duration:   climb.Duration,
		PointCount: len(climb.Accel),
	}

	// Heart rate stats
	if len(climb.HeartRate) > 0 {
		total := 0
		peak := 0
		for _, hr := range climb.HeartRate {
			total += hr.BPM
			if hr.BPM > peak {
				peak = hr.BPM
			}
		}
		m.PeakHR = peak
		m.AvgHR = total / len(climb.HeartRate)
	}

	// Accel range
	if len(climb.Accel) > 0 {
		var minX, maxX, minY, maxY, minZ, maxZ float64
		minX, minY, minZ = math.MaxFloat64, math.MaxFloat64, math.MaxFloat64
		maxX, maxY, maxZ = -math.MaxFloat64, -math.MaxFloat64, -math.MaxFloat64

		for _, p := range climb.Accel {
			if p.X < minX { minX = p.X }
			if p.X > maxX { maxX = p.X }
			if p.Y < minY { minY = p.Y }
			if p.Y > maxY { maxY = p.Y }
			if p.Z < minZ { minZ = p.Z }
			if p.Z > maxZ { maxZ = p.Z }
		}
		m.AccelRange.X = maxX - minX
		m.AccelRange.Y = maxY - minY
		m.AccelRange.Z = maxZ - minZ
	}

	return m
}

// GenerateStyle calls Claude to generate a style config for the given climb.
// Falls back to a deterministic preset on failure.
func (c *ClaudeClient) GenerateStyle(climb ClimbData) (StyleConfig, error) {
	if c.apiKey == "" {
		return fallbackStyle(climb.Grade), nil
	}

	metrics := ComputeMetrics(climb)
	metricsJSON, _ := json.Marshal(metrics)

	reqBody := claudeRequest{
		Model:     claudeModel,
		MaxTokens: 512,
		System:    systemPrompt,
		Messages: []claudeMessage{
			{Role: "user", Content: string(metricsJSON)},
		},
	}

	bodyBytes, _ := json.Marshal(reqBody)

	req, err := http.NewRequest("POST", "https://api.anthropic.com/v1/messages", bytes.NewReader(bodyBytes))
	if err != nil {
		return fallbackStyle(climb.Grade), fmt.Errorf("create request: %w", err)
	}

	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-api-key", c.apiKey)
	req.Header.Set("anthropic-version", "2023-06-01")

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return fallbackStyle(climb.Grade), fmt.Errorf("api call: %w", err)
	}
	defer resp.Body.Close()

	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		return fallbackStyle(climb.Grade), fmt.Errorf("read response: %w", err)
	}

	if resp.StatusCode != 200 {
		log.Printf("claude api error %d: %s", resp.StatusCode, string(respBody))
		return fallbackStyle(climb.Grade), fmt.Errorf("api status %d", resp.StatusCode)
	}

	var claudeResp claudeResponse
	if err := json.Unmarshal(respBody, &claudeResp); err != nil {
		return fallbackStyle(climb.Grade), fmt.Errorf("parse response: %w", err)
	}

	if len(claudeResp.Content) == 0 {
		return fallbackStyle(climb.Grade), fmt.Errorf("empty response")
	}

	text := claudeResp.Content[0].Text

	// Try to extract JSON from the response (handle markdown code blocks)
	text = strings.TrimSpace(text)
	if strings.HasPrefix(text, "```") {
		lines := strings.Split(text, "\n")
		// Remove first and last line (code fence)
		if len(lines) >= 3 {
			text = strings.Join(lines[1:len(lines)-1], "\n")
		}
	}

	var style StyleConfig
	if err := json.Unmarshal([]byte(text), &style); err != nil {
		log.Printf("claude response parse failed, retrying: %v\nraw: %s", err, text)
		// Retry once
		style2, err2 := c.retryGenerate(climb)
		if err2 != nil {
			log.Printf("retry also failed: %v", err2)
			return fallbackStyle(climb.Grade), nil
		}
		return style2, nil
	}

	log.Printf("claude generated style: %d effects for %s", len(style.Effects), climb.Grade)
	return style, nil
}

func (c *ClaudeClient) retryGenerate(climb ClimbData) (StyleConfig, error) {
	metrics := ComputeMetrics(climb)
	metricsJSON, _ := json.Marshal(metrics)

	reqBody := claudeRequest{
		Model:     claudeModel,
		MaxTokens: 512,
		System:    systemPrompt,
		Messages: []claudeMessage{
			{Role: "user", Content: string(metricsJSON)},
			{Role: "assistant", Content: "I'll provide only valid JSON:\n{"},
		},
	}

	bodyBytes, _ := json.Marshal(reqBody)

	req, _ := http.NewRequest("POST", "https://api.anthropic.com/v1/messages", bytes.NewReader(bodyBytes))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-api-key", c.apiKey)
	req.Header.Set("anthropic-version", "2023-06-01")

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return StyleConfig{}, err
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)
	if resp.StatusCode != 200 {
		return StyleConfig{}, fmt.Errorf("retry api status %d", resp.StatusCode)
	}

	var claudeResp claudeResponse
	if err := json.Unmarshal(respBody, &claudeResp); err != nil {
		return StyleConfig{}, err
	}

	if len(claudeResp.Content) == 0 {
		return StyleConfig{}, fmt.Errorf("empty retry response")
	}

	// Prepend the "{" we seeded in the assistant message
	text := "{" + claudeResp.Content[0].Text

	var style StyleConfig
	if err := json.Unmarshal([]byte(text), &style); err != nil {
		return StyleConfig{}, fmt.Errorf("retry parse: %w", err)
	}

	return style, nil
}

// fallbackStyle returns a deterministic style based on grade.
func fallbackStyle(grade string) StyleConfig {
	// Parse grade number
	gradeNum := 0
	if len(grade) >= 2 && (grade[0] == 'V' || grade[0] == 'v') {
		for _, c := range grade[1:] {
			if c >= '0' && c <= '9' {
				gradeNum = gradeNum*10 + int(c-'0')
			}
		}
	}

	effects := []EffectConfig{
		{Type: "midpoint-displacement", Params: map[string]any{
			"depth":     float64(3 + gradeNum/3),
			"roughness": 0.3 + float64(gradeNum)*0.07,
		}},
	}

	if gradeNum >= 3 {
		effects = append(effects, EffectConfig{
			Type: "noise-displacement",
			Params: map[string]any{
				"scale":     0.02,
				"amplitude": 5.0 + float64(gradeNum),
			},
		})
	}

	if gradeNum >= 5 {
		effects = append(effects, EffectConfig{
			Type: "fragmentation",
			Params: map[string]any{
				"pieces":  float64(3 + gradeNum/2),
				"gapSize": 0.02,
				"scatter": 5.0 + float64(gradeNum),
			},
		})
	}

	if gradeNum <= 4 {
		effects = append(effects, EffectConfig{
			Type: "harmonic-oscillation",
			Params: map[string]any{
				"layers":        float64(2 + gradeNum/2),
				"baseAmplitude": 6.0 + float64(gradeNum),
				"baseFrequency": 0.08,
			},
		})
	}

	// Always bloom
	effects = append(effects, EffectConfig{
		Type: "bloom-glow",
		Params: map[string]any{
			"radius":    12.0 + float64(gradeNum)*1.5,
			"intensity": 0.5 + float64(gradeNum)*0.05,
		},
	})

	if gradeNum >= 4 {
		effects = append(effects, EffectConfig{
			Type: "particle-emission",
			Params: map[string]any{
				"density": 0.1 + float64(gradeNum)*0.02,
				"spread":  15.0 + float64(gradeNum)*2,
				"size":    2.0,
			},
		})
	}

	return StyleConfig{
		Effects:   effects,
		BaseWidth: 2.5 + float64(gradeNum)*0.15,
		Opacity:   0.9 - float64(gradeNum)*0.02,
	}
}
