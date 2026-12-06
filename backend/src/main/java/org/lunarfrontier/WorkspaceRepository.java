package org.lunarfrontier;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Optional;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class WorkspaceRepository {
    private final JdbcTemplate jdbc;
    private final ObjectMapper json;

    public WorkspaceRepository(JdbcTemplate jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    public Optional<WorkspaceSnapshot> find() {
        return jdbc.query("SELECT state_json, version FROM mission_workspace WHERE id = 1", (row, index) ->
            new WorkspaceSnapshot(decode(row.getString("state_json")), row.getLong("version"))
        ).stream().findFirst();
    }

    public Optional<WorkspaceSnapshot> save(WorkspaceSnapshot snapshot) {
        long version = snapshot.version();
        String state = encode(snapshot.data());
        if (version == 0) {
            try {
                jdbc.update("INSERT INTO mission_workspace (id, version, state_json) VALUES (1, 1, ?)", state);
            } catch (DuplicateKeyException exception) {
                return Optional.empty();
            }
        } else {
            int changed = jdbc.update("UPDATE mission_workspace SET state_json = ?, version = version + 1 WHERE id = 1 AND version = ?", state, version);
            if (changed == 0) return Optional.empty();
        }
        return Optional.of(new WorkspaceSnapshot(snapshot.data(), version + 1));
    }

    private String encode(WorkspaceSnapshot.Workspace workspace) {
        try {
            return json.writeValueAsString(workspace);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Unable to encode workspace state", exception);
        }
    }

    private WorkspaceSnapshot.Workspace decode(String state) {
        try {
            return json.readValue(state, WorkspaceSnapshot.Workspace.class);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Unable to decode saved workspace state", exception);
        }
    }
}
