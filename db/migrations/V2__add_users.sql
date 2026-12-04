CREATE TABLE users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(50) NOT NULL UNIQUE,
    role ENUM('doctor', 'front_desk') NOT NULL,
    password_salt VARCHAR(32) NOT NULL,
    password_hash VARCHAR(128) NOT NULL,
    CONSTRAINT chk_salt_length CHECK (CHAR_LENGTH(password_salt) = 16 * 2),
    CONSTRAINT chk_hash_length CHECK (CHAR_LENGTH(password_hash) = 64 * 2)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;