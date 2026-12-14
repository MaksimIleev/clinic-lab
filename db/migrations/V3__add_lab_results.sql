-- V3: lab results, one row per test ordered at an appointment (a "visit" in the domain types).
-- value is NULL while status = 'pending' (the lab has not answered yet).
CREATE TABLE lab_results (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  appointment_id INT UNSIGNED NOT NULL,
  test_name VARCHAR(100) NOT NULL,
  value DECIMAL(10,2) NULL,
  unit VARCHAR(20) NOT NULL,
  status ENUM('pending','final','corrected') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_lab_results_appointment FOREIGN KEY (appointment_id) REFERENCES appointments (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
