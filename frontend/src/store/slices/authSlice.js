import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api/axios';

// Helper to safely get stored user from localStorage
const getStoredUser = () => {
  try {
    const saved = localStorage.getItem('shopon_user');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

const initialToken = localStorage.getItem('shopon_token') || null;
const initialUser = getStoredUser();

export const fetchCurrentUser = createAsyncThunk(
  'auth/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get('/auth/me');
      if (res.data.success && res.data.user) {
        localStorage.setItem('shopon_user', JSON.stringify(res.data.user));
        return res.data.user;
      }
      return rejectWithValue('User payload missing');
    } catch (err) {
      localStorage.removeItem('shopon_token');
      localStorage.removeItem('shopon_user');
      return rejectWithValue(err.response?.data?.message || 'Session expired');
    }
  }
);

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.data.success) {
        localStorage.setItem('shopon_token', res.data.token);
        localStorage.setItem('shopon_user', JSON.stringify(res.data.user));
        return res.data;
      }
      return rejectWithValue('Login failed');
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Login failed');
    }
  }
);

export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async (userData, { rejectWithValue }) => {
    try {
      const res = await api.post('/auth/register', userData);
      if (res.data.success) {
        localStorage.setItem('shopon_token', res.data.token);
        localStorage.setItem('shopon_user', JSON.stringify(res.data.user));
        return res.data;
      }
      return rejectWithValue('Registration failed');
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Registration failed');
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: initialUser,
    token: initialToken,
    loading: !!initialToken && !initialUser,
    error: null
  },
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.loading = false;
      state.error = null;
      localStorage.removeItem('shopon_token');
      localStorage.removeItem('shopon_user');
    },
    updateUser: (state, action) => {
      state.user = { ...state.user, ...action.payload };
      localStorage.setItem('shopon_user', JSON.stringify(state.user));
    },
    clearAuthError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // fetchCurrentUser
      .addCase(fetchCurrentUser.pending, (state) => {
        if (!state.user) state.loading = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.error = null;
      })
      .addCase(fetchCurrentUser.rejected, (state, action) => {
        state.loading = false;
        state.user = null;
        state.token = null;
        state.error = action.payload;
      })

      // loginUser
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // registerUser
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.error = null;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const { logout, updateUser, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
