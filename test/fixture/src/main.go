package main

import (
	"fmt"
	"net/http"
	"time"
)

type Server struct {
	Addr    string
	Timeout time.Duration
}

func (s *Server) Health(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	fmt.Fprintf(w, `{"ok":true,"uptime":%q}`, time.Since(start).Round(time.Second))
}

var start = time.Now()

func main() {
	s := &Server{Addr: ":8080", Timeout: 5 * time.Second}
	http.HandleFunc("/health", s.Health)
	_ = http.ListenAndServe(s.Addr, nil)
}
