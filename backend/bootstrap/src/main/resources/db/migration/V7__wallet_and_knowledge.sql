create table wallet_balance (
    username varchar(32) primary key references chat_account(username),
    available bigint not null default 0 check (available >= 0)
);

create table wallet_order (
    id uuid primary key,
    username varchar(32) not null references chat_account(username),
    request_key uuid not null,
    direction varchar(8) not null check (direction in ('DEPOSIT', 'WITHDRAW')),
    channel varchar(8) not null check (channel in ('BANK', 'CASH')),
    amount bigint not null check (amount between 1000 and 50000000),
    status varchar(9) not null default 'PENDING' check (status in ('PENDING', 'SETTLED', 'REJECTED')),
    reference varchar(100),
    admin varchar(32) references chat_account(username),
    created_at timestamptz not null default now(),
    decided_at timestamptz,
    unique (username, request_key),
    check ((status = 'PENDING') = (decided_at is null)),
    check ((status = 'SETTLED') = (reference is not null))
);
create unique index wallet_bank_reference on wallet_order (channel, lower(reference)) where reference is not null;
create index wallet_order_owner on wallet_order (username, created_at desc);

create table knowledge_article (
    id bigint generated always as identity primary key,
    module varchar(30) not null check (module in ('TU_VI','BAT_TU','CAN_XUONG','SAO_HAN','DAI_TIEU_HAN')),
    title varchar(120) not null,
    source varchar(240) not null,
    content text not null check (char_length(content) between 1 and 6000),
    version integer not null default 1,
    updated_by varchar(32) not null references chat_account(username),
    updated_at timestamptz not null default now()
);
