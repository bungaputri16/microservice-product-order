package rabbit

import (
    "log"
    "github.com/rabbitmq/amqp091-go"
)

func Connect() *amqp091.Connection {
    // ✅ ganti 'rabbitmq' -> 'localhost'
    conn, err := amqp091.Dial("amqp://guest:guest@localhost:5672/")
    if err != nil {
        log.Fatalf("RabbitMQ connect error: %v", err)
    }
    return conn
}
