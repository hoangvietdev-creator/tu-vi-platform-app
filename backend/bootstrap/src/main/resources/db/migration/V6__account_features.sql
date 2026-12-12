alter table chat_account
    add column enabled boolean not null default true,
    add column platform_admin boolean not null default false,
    add column session_version bigint not null default 0,
    add column recovery_email varchar(254) unique,
    add column avatar bytea check (octet_length(avatar) <= 262144),
    add column facebook varchar(240),
    add column zalo varchar(32),
    add column phone varchar(32),
    add column contact_at timestamptz;

update chat_account set contact_at = consent_at where consent_at is not null;

create table account_ticket (
    digest char(64) primary key,
    username varchar(32) not null references chat_account(username),
    purpose varchar(8) not null check (purpose in ('VERIFY', 'RESET')),
    email varchar(254) not null,
    expires_at timestamptz not null,
    unique (username, purpose)
);

alter table chat_message add column client_id uuid;
create unique index chat_message_replay_idx on chat_message (sender, client_id) where client_id is not null;
create index chat_message_inbox_idx on chat_message (recipient, sender, id desc);
