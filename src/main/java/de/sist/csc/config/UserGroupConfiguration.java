package de.sist.csc.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Configuration
@ConfigurationProperties(prefix = "csc")
@Data
public class UserGroupConfiguration {

    private List<UserGroup> groups = new ArrayList<>();

    @Data
    public static class UserGroup {
        private String name;
        private List<User> users = new ArrayList<>();
    }

    @Data
    public static class User {
        private String username;
        private String password;
    }

    public Map<String, String> getUserToGroupMap() {
        Map<String, String> userToGroup = new HashMap<>();
        for (UserGroup group : groups) {
            for (User user : group.getUsers()) {
                userToGroup.put(user.getUsername(), group.getName());
            }
        }
        return userToGroup;
    }

    public String getGroupForUser(String username) {
        for (UserGroup group : groups) {
            for (User user : group.getUsers()) {
                if (user.getUsername().equalsIgnoreCase(username)) {
                    return group.getName();
                }
            }
        }
        return null;
    }

    public List<User> getAllUsers() {
        List<User> allUsers = new ArrayList<>();
        for (UserGroup group : groups) {
            allUsers.addAll(group.getUsers());
        }
        return allUsers;
    }
}