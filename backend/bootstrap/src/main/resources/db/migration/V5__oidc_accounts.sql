alter table chat_account
    alter column password_hash drop not null,
    add column oidc_issuer varchar(512),
    add column oidc_subject varchar(255),
    add constraint chat_account_oidc_key unique (oidc_issuer, oidc_subject),
    add constraint chat_account_login_identity check (
        (password_hash is not null and oidc_issuer is null and oidc_subject is null)
        or (password_hash is null and oidc_issuer is not null and oidc_subject is not null)
    );
