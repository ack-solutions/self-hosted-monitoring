import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1795942800000 implements MigrationInterface {
  name = 'InitialSchema1795942800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        email varchar(254) NOT NULL,
        name varchar(100) NOT NULL,
        password_hash varchar(255) NOT NULL,
        theme_preference varchar(10) NOT NULL DEFAULT 'system',
        password_changed_at timestamptz NOT NULL DEFAULT now(),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT uq_users_email UNIQUE (email),
        CONSTRAINT chk_users_email_lower CHECK (email = lower(email)),
        CONSTRAINT chk_users_theme CHECK (theme_preference IN ('system', 'light', 'dark'))
      )
    `);

    await queryRunner.query(`
      CREATE TABLE sessions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        token_hash char(64) NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        last_used_at timestamptz NOT NULL DEFAULT now(),
        expires_at timestamptz NOT NULL,
        ip_address varchar(45),
        user_agent varchar(255),
        CONSTRAINT uq_sessions_token_hash UNIQUE (token_hash)
      )
    `);
    await queryRunner.query(`CREATE INDEX idx_sessions_user_id ON sessions (user_id)`);
    await queryRunner.query(`CREATE INDEX idx_sessions_expires_at ON sessions (expires_at)`);

    await queryRunner.query(`
      CREATE TABLE monitors (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(100) NOT NULL,
        url varchar(2048) NOT NULL,
        method varchar(10) NOT NULL,
        expected_status smallint NOT NULL,
        interval_seconds integer NOT NULL,
        timeout_ms integer NOT NULL,
        description varchar(500),
        enabled boolean NOT NULL DEFAULT true,
        status varchar(10) NOT NULL,
        status_changed_at timestamptz NOT NULL DEFAULT now(),
        last_checked_at timestamptz,
        last_response_time_ms integer,
        last_status_code smallint,
        last_error_category varchar(30),
        last_error_message varchar(500),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT chk_monitors_method CHECK (method IN ('GET', 'HEAD', 'POST')),
        CONSTRAINT chk_monitors_status CHECK (status IN ('pending', 'up', 'down', 'paused')),
        CONSTRAINT chk_monitors_expected_status CHECK (expected_status BETWEEN 100 AND 599),
        CONSTRAINT chk_monitors_interval CHECK (interval_seconds BETWEEN 30 AND 86400),
        CONSTRAINT chk_monitors_timeout CHECK (timeout_ms BETWEEN 1000 AND 60000),
        CONSTRAINT chk_monitors_timeout_below_interval CHECK (timeout_ms < interval_seconds * 1000),
        CONSTRAINT chk_monitors_paused_state CHECK ((status = 'paused') = (NOT enabled))
      )
    `);
    await queryRunner.query(`CREATE INDEX idx_monitors_status ON monitors (status)`);
    await queryRunner.query(`CREATE INDEX idx_monitors_created_at ON monitors (created_at DESC)`);

    await queryRunner.query(`
      CREATE TABLE check_results (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        monitor_id uuid NOT NULL REFERENCES monitors (id) ON DELETE CASCADE,
        checked_at timestamptz NOT NULL,
        status varchar(10) NOT NULL,
        status_code smallint,
        response_time_ms integer,
        error_category varchar(30),
        error_message varchar(500),
        CONSTRAINT chk_check_results_status CHECK (status IN ('up', 'down')),
        CONSTRAINT chk_check_results_error CHECK (
          (status = 'up' AND error_category IS NULL) OR (status = 'down' AND error_category IS NOT NULL)
        ),
        CONSTRAINT chk_check_results_response_time CHECK (response_time_ms IS NULL OR response_time_ms >= 0)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX idx_check_results_monitor_checked_at ON check_results (monitor_id, checked_at DESC)`,
    );
    await queryRunner.query(
      `CREATE INDEX idx_check_results_checked_at ON check_results (checked_at)`,
    );

    await queryRunner.query(`
      CREATE TABLE incidents (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        monitor_id uuid NOT NULL REFERENCES monitors (id) ON DELETE CASCADE,
        started_at timestamptz NOT NULL,
        resolved_at timestamptz,
        resolution varchar(20),
        cause_category varchar(30),
        cause_message varchar(500),
        CONSTRAINT chk_incidents_resolution CHECK (resolution IN ('recovered', 'monitor_paused')),
        CONSTRAINT chk_incidents_resolved_pair CHECK ((resolved_at IS NULL) = (resolution IS NULL)),
        CONSTRAINT chk_incidents_order CHECK (resolved_at IS NULL OR resolved_at >= started_at)
      )
    `);
    await queryRunner.query(`CREATE INDEX idx_incidents_monitor_id ON incidents (monitor_id)`);
    await queryRunner.query(`CREATE INDEX idx_incidents_started_at ON incidents (started_at DESC)`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX uq_incidents_one_open_per_monitor ON incidents (monitor_id) WHERE resolved_at IS NULL`,
    );

    await queryRunner.query(`
      CREATE TABLE app_settings (
        id smallint PRIMARY KEY DEFAULT 1,
        default_interval_seconds integer NOT NULL,
        default_timeout_ms integer NOT NULL,
        default_expected_status smallint NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT chk_app_settings_singleton CHECK (id = 1),
        CONSTRAINT chk_app_settings_interval CHECK (default_interval_seconds BETWEEN 30 AND 86400),
        CONSTRAINT chk_app_settings_timeout CHECK (default_timeout_ms BETWEEN 1000 AND 60000),
        CONSTRAINT chk_app_settings_timeout_below_interval CHECK (default_timeout_ms < default_interval_seconds * 1000),
        CONSTRAINT chk_app_settings_expected_status CHECK (default_expected_status BETWEEN 100 AND 599)
      )
    `);
    await queryRunner.query(`
      INSERT INTO app_settings (id, default_interval_seconds, default_timeout_ms, default_expected_status)
      VALUES (1, 60, 10000, 200)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE app_settings`);
    await queryRunner.query(`DROP TABLE incidents`);
    await queryRunner.query(`DROP TABLE check_results`);
    await queryRunner.query(`DROP TABLE monitors`);
    await queryRunner.query(`DROP TABLE sessions`);
    await queryRunner.query(`DROP TABLE users`);
  }
}
