package handler

import (
    "context"
    "encoding/json"
    "fmt"
    "net/http"
    "time"

    "github.com/gin-gonic/gin"
    "github.com/jackc/pgx/v5/pgxpool"
    "github.com/rabbitmq/amqp091-go"
    // "order-service/model"
)

type OrderHandler struct {
    DB   *pgxpool.Pool
    MQ   *amqp091.Channel
}

type CreateOrderReq struct {
    ProductID int `json:"productId"`
}

func (h *OrderHandler) CreateOrder(c *gin.Context) {
    var req CreateOrderReq
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    // 1️⃣ cek product ke product-service
    var price float64
    // productURL := fmt.Sprintf("http://product-service:3000/products/%d", req.ProductID)
	productURL := fmt.Sprintf("http://localhost:3000/products/%d", req.ProductID)
    resp, err := http.Get(productURL)
    if err != nil || resp.StatusCode != 200 {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Product not found"})
        return
    }
    var product struct {
        Price float64 `json:"price"`
    }
    json.NewDecoder(resp.Body).Decode(&product)
    price = product.Price

    // 2️⃣ simpan order ke DB
    ctx := context.Background()
    var newID int
    err = h.DB.QueryRow(ctx,
        "INSERT INTO orders (product_id, total_price) VALUES ($1,$2) RETURNING id",
        req.ProductID, price,
    ).Scan(&newID)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    // 3️⃣ publish event order.created
    body, _ := json.Marshal(gin.H{"productId": req.ProductID})
    h.MQ.PublishWithContext(ctx,
        "", "order_queue", false, false,
        amqp091.Publishing{
            ContentType: "application/json",
            Body:        body,
        },
    )

    c.JSON(http.StatusCreated, gin.H{
        "id":         newID,
        "productId":  req.ProductID,
        "totalPrice": price,
        "status":     "PENDING",
        "createdAt":  time.Now(),
    })
}
