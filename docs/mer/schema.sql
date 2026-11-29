-- nassauTickets · modelo relacional para MySQL 8.0
-- A versão atual do backend guarda os dados em memória (ver README); este script é o
-- modelo de referência para a persistência em banco.

CREATE DATABASE IF NOT EXISTS nassautickets CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE nassautickets;

CREATE TABLE usuario (
  login       VARCHAR(30)  NOT NULL PRIMARY KEY,
  nome        VARCHAR(100) NOT NULL,
  senha_hash  VARCHAR(200) NOT NULL,           -- scrypt: salt:hash
  gestor      BOOLEAN      NOT NULL DEFAULT FALSE
) ENGINE=InnoDB;

CREATE TABLE guiche (
  numero INT NOT NULL PRIMARY KEY
) ENGINE=InnoDB;

CREATE TABLE tipo_senha (
  sigla             CHAR(2)      NOT NULL PRIMARY KEY,   -- SP, SG, SE
  nome              VARCHAR(40)  NOT NULL,
  prioridade        INT          NOT NULL,               -- 1 = maior
  tm_referencia_min INT          NOT NULL
) ENGINE=InnoDB;

INSERT INTO tipo_senha (sigla, nome, prioridade, tm_referencia_min) VALUES
  ('SP', 'Prioritária',        1, 15),
  ('SE', 'Retirada de exames', 2, 1),
  ('SG', 'Geral',              3, 5);

CREATE TABLE senha (
  id         BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
  numero     VARCHAR(16) NOT NULL UNIQUE,                -- YYMMDD-PPSQ
  tipo       CHAR(2)     NOT NULL,
  data       DATE        NOT NULL,
  sequencia  INT         NOT NULL,
  estado     ENUM('EMITIDA','AGUARDANDO','CHAMADA','CHAMADA_NOVAMENTE',
                  'EM_ATENDIMENTO','ATENDIDA','NAO_COMPARECEU','DESCARTADA') NOT NULL,
  emitida_em DATETIME    NOT NULL,
  atendente  VARCHAR(30) NULL,
  guiche     INT         NULL,
  inicio_em  DATETIME    NULL,
  fim_em     DATETIME    NULL,
  UNIQUE KEY uq_sequencia (data, tipo, sequencia),
  KEY idx_fila (data, estado, tipo, sequencia),
  CONSTRAINT fk_senha_tipo      FOREIGN KEY (tipo)      REFERENCES tipo_senha (sigla),
  CONSTRAINT fk_senha_atendente FOREIGN KEY (atendente) REFERENCES usuario (login),
  CONSTRAINT fk_senha_guiche    FOREIGN KEY (guiche)    REFERENCES guiche (numero)
) ENGINE=InnoDB;

CREATE TABLE chamada (
  id         BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
  senha_id   BIGINT      NOT NULL,
  atendente  VARCHAR(30) NOT NULL,
  guiche     INT         NOT NULL,
  ordem      BIGINT      NOT NULL,                       -- ordem global, usada no painel
  chamada_em DATETIME    NOT NULL,
  KEY idx_painel (chamada_em, ordem),
  CONSTRAINT fk_chamada_senha     FOREIGN KEY (senha_id)  REFERENCES senha (id),
  CONSTRAINT fk_chamada_atendente FOREIGN KEY (atendente) REFERENCES usuario (login),
  CONSTRAINT fk_chamada_guiche    FOREIGN KEY (guiche)    REFERENCES guiche (numero)
) ENGINE=InnoDB;

CREATE TABLE historico_estado (
  id       BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
  senha_id BIGINT      NOT NULL,
  estado   VARCHAR(20) NOT NULL,
  em       DATETIME    NOT NULL,
  CONSTRAINT fk_hist_senha FOREIGN KEY (senha_id) REFERENCES senha (id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- Concorrência: escolha da próxima senha sem entregar a mesma a dois atendentes.
-- Executar dentro de uma transação. SKIP LOCKED faz cada atendente travar uma
-- linha diferente em vez de esperar o outro.
--
--   START TRANSACTION;
--   SELECT id FROM senha
--    WHERE data = CURDATE() AND estado = 'AGUARDANDO' AND tipo = :tipo_escolhido
--    ORDER BY sequencia
--    LIMIT 1
--    FOR UPDATE SKIP LOCKED;
--   UPDATE senha SET estado = 'CHAMADA', atendente = :login, guiche = :guiche WHERE id = :id;
--   INSERT INTO chamada (...) VALUES (...);
--   INSERT INTO historico_estado (...) VALUES (...);
--   COMMIT;
-- ---------------------------------------------------------------------------
