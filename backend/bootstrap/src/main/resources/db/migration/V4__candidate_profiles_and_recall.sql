alter table chat_account
    add column display_name varchar(80),
    add column birth_date date,
    add column birth_time time,
    add column birth_gender varchar(6) check (birth_gender in ('MALE', 'FEMALE')),
    add column consent_at timestamptz,
    add constraint chat_account_consent_requires_birth
        check (consent_at is null or (birth_date is not null and birth_time is not null and birth_gender is not null));

create index chat_account_visible_idx on chat_account (username) where consent_at is not null;
alter table chat_message add column revoked boolean not null default false;
