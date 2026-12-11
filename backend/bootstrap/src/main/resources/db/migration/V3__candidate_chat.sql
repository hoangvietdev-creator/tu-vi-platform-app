create table chat_account (
    username varchar(32) primary key,
    password_hash varchar(60) not null
);

create table chat_message (
    id bigint generated always as identity primary key,
    sender varchar(32) not null references chat_account(username),
    recipient varchar(32) not null references chat_account(username),
    body varchar(1000) not null,
    sent_at timestamptz not null default now(),
    check (sender <> recipient)
);

create index chat_message_participants_idx on chat_message (sender, recipient, id desc);
