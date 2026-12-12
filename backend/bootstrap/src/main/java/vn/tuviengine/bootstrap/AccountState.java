package vn.tuviengine.bootstrap;

import jakarta.servlet.http.HttpSession;

import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

@Service
@Profile("storage")
class AccountState {
    private static final String SESSION_VERSION = AccountState.class.getName();
    private final JdbcClient db;

    AccountState(JdbcClient db) {
        this.db = db;
    }

    Account access(String user) {
        return db.sql(
                        """
                select enabled, platform_admin, session_version from chat_account where username = :user
                """)
                .param("user", user)
                .query(Account.class)
                .optional()
                .orElse(null);
    }

    boolean start(String user, HttpSession session) {
        var account = access(user);
        if (account == null || !account.enabled()) return false;
        session.setAttribute(SESSION_VERSION, account.sessionVersion());
        return true;
    }

    boolean current(String user, HttpSession session) {
        if (session == null) return false;
        try {
            var account = access(user);
            return account != null
                    && account.enabled()
                    && Long.valueOf(account.sessionVersion())
                            .equals(session.getAttribute(SESSION_VERSION));
        } catch (IllegalStateException revoked) {
            return false;
        }
    }

    record Account(boolean enabled, boolean platformAdmin, long sessionVersion) {}
}
