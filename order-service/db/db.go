// order-service/db/db.go
package db

import (
    "context"
    "log"

    "github.com/jackc/pgx/v5/pgxpool"
)

func Connect() *pgxpool.Pool {
    // 👉 Disini taruh DSN
    // dsn := "postgres://user:password@postgres_db:5432/appdb"
	dsn := "postgres://user:password@localhost:5432/appdb"


    pool, err := pgxpool.New(context.Background(), dsn)
    if err != nil {
        log.Fatalf("DB connect error: %v", err)
    }
    return pool
}
