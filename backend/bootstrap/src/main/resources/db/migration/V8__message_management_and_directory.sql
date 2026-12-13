alter table chat_message add column edited_at timestamptz;

create table chat_message_hidden (
    username varchar(32) not null references chat_account(username),
    message_id bigint not null references chat_message(id),
    primary key (username, message_id)
);

create index chat_candidate_directory on chat_account (username)
    where enabled and (consent_at is not null or contact_at is not null);

create index chat_message_hidden_lookup on chat_message_hidden (message_id);

create extension if not exists pg_trgm;

create index chat_candidate_name_search
    on chat_account using gin (lower(username || ' ' || coalesce(display_name, '')) gin_trgm_ops)
    where enabled and (consent_at is not null or contact_at is not null);
