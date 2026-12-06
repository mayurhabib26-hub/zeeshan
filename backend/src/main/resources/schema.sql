CREATE TABLE IF NOT EXISTS mission_workspace (
    id INT NOT NULL PRIMARY KEY,
    version BIGINT NOT NULL,
    state_json LONGTEXT NOT NULL
);
