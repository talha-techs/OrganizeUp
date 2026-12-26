import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../utils/api";
import { unsubscribeUserFromPush } from "../../utils/pushManager";
import { markKnownUser } from "../../utils/authRedirect";

// Only persist user profile (not the token — auth uses httpOnly cookies)
const parseStoredUser = () => {
  try {
    const raw = localStorage.getItem("user");
    if (!raw || raw === "undefined" || raw === "null") return null;
    return JSON.parse(raw);
  } catch {
    localStorage.removeItem("user");
    return null;
  }
};

const initialState = {
  user: parseStoredUser(),
  stats: null,
  notes: [],
  isLoading: false,
  isStatsLoading: false,
  error: null,
};

export const fetchUserStats = createAsyncThunk(
  "auth/fetchUserStats",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/auth/stats");
      return data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch stats",
      );
    }
  },
);

export const register = createAsyncThunk(
  "auth/register",
  async (userData, { rejectWithValue }) => {
    try {
      const { data } = await api.post("/auth/register", userData);
      localStorage.setItem("user", JSON.stringify(data.user));
      if (data.token) {
        localStorage.setItem("token", data.token);
      }
      return data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Registration failed",
      );
    }
  },
);

export const login = createAsyncThunk(
  "auth/login",
  async (userData, { rejectWithValue }) => {
    try {
      const { data } = await api.post("/auth/login", userData);
      localStorage.setItem("user", JSON.stringify(data.user));
      if (data.token) {
        localStorage.setItem("token", data.token);
      }
      return data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || "Login failed");
    }
  },
);

export const getMe = createAsyncThunk(
  "auth/getMe",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/auth/me");
      localStorage.setItem("user", JSON.stringify(data.user));
      return data;
    } catch (error) {
      return rejectWithValue({
        status: error.response?.status || null,
        message: error.response?.data?.message || "Failed to fetch user",
      });
    }
  },
);

export const updateProfile = createAsyncThunk(
  "auth/updateProfile",
  async (formData, { rejectWithValue }) => {
    try {
      const isFormData = typeof FormData !== "undefined" && formData instanceof FormData;
      const { data } = await api.put("/auth/profile", formData, {
        headers: isFormData ? { "Content-Type": "multipart/form-data" } : { "Content-Type": "application/json" },
      });
      localStorage.setItem("user", JSON.stringify(data.user));
      return data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || "Update failed");
    }
  },
);

export const markNotificationsRead = createAsyncThunk(
  "auth/markNotificationsRead",
  async (_, { rejectWithValue }) => {
    try {
      await api.put("/auth/notifications/mark-read");
      return true;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || "Failed");
    }
  },
);

export const logout = createAsyncThunk("auth/logout", async () => {
  try {
    await unsubscribeUserFromPush().catch(() => {});
    await api.post("/auth/logout");
  } catch (err) {
    console.warn("Logout request error:", err.message);
  }
  localStorage.removeItem("user");
  localStorage.removeItem("token");
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setCredentials: (state, action) => {
      state.user = action.payload.user;
      markKnownUser();
      localStorage.setItem("user", JSON.stringify(action.payload.user));
      if (action.payload.token) {
        localStorage.setItem("token", action.payload.token);
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Register
      .addCase(register.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        markKnownUser();
      })
      .addCase(register.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Login
      .addCase(login.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        markKnownUser();
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Get Me
      .addCase(getMe.fulfilled, (state, action) => {
        state.user = action.payload.user;
        markKnownUser();
        if (action.payload.token) {
          localStorage.setItem("token", action.payload.token);
        }
      })
      .addCase(getMe.rejected, (state, action) => {
        // Only invalidate local session if the backend explicitly returned 401 Unauthorized.
        // Do not log out on transient network errors, cold-start 5xx, or 429 rate limits during reload.
        if (action.payload?.status === 401) {
          state.user = null;
          localStorage.removeItem("user");
          localStorage.removeItem("token");
        }
      })
      // Update Profile
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload.user;
      })
      // Mark notifications read
      .addCase(markNotificationsRead.fulfilled, (state) => {
        if (state.user?.notifications) {
          state.user.notifications = state.user.notifications.map((n) => ({
            ...n,
            read: true,
          }));
        }
      })
      // Logout
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.stats = null;
        state.notes = [];
      })
      // Fetch User Stats
      .addCase(fetchUserStats.pending, (state) => {
        state.isStatsLoading = true;
      })
      .addCase(fetchUserStats.fulfilled, (state, action) => {
        state.isStatsLoading = false;
        state.stats = action.payload.stats;
        state.notes = action.payload.notes;
      })
      .addCase(fetchUserStats.rejected, (state) => {
        state.isStatsLoading = false;
      })
      .addMatcher(
        (action) => action.type === 'books/updateVideoProgress/fulfilled',
        (state, action) => {
          if (state.user && action.payload?.videoProgress) {
            state.user.videoProgress = action.payload.videoProgress;
          }
        },
      );
  },
});

export const { clearError, setCredentials } = authSlice.actions;
export default authSlice.reducer;
