package main

import (
    "fmt"
    "log"
    "order-service/db"
	"order-service/handler"
    "order-service/rabbit"
    "encoding/json"

	"github.com/gin-gonic/gin"
)

type ProductCreatedEvent struct {
    ID       int    `json:"id"`
    Name     string `json:"name"`
    Price    int    `json:"price"`
    Qty      int    `json:"qty"`
}

func main() {
    pool := db.Connect()
    conn := rabbit.Connect()
    ch, _ := conn.Channel()

    // declare queue (pastikan sama dengan yang emit di NestJS)
    q, err := ch.QueueDeclare(
        "product_queue",
        true,
        false,
        false,
        false,
        nil,
    )
    if err != nil {
        log.Fatal(err)
    }

    msgs, err := ch.Consume(
        q.Name,
        "",
        true,
        false,
        false,
        false,
        nil,
    )
    if err != nil {
        log.Fatal(err)
    }

    go func() {
        for msg := range msgs {
            var event ProductCreatedEvent
            if err := json.Unmarshal(msg.Body, &event); err != nil {
                log.Println("Failed parse event:", err)
                continue
            }
            fmt.Println("Received product.created event:", event)
            // di sini bisa panggil function update qty atau log
        }
    }()

    fmt.Println("Subscriber running...")

    // HTTP server
    r := gin.Default()
    h := &handler.OrderHandler{DB: pool, MQ: ch}
    r.POST("/orders", h.CreateOrder)
    r.Run(":4000")
}
