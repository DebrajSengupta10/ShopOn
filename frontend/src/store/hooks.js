import { useDispatch, useSelector } from 'react-redux';
import { useCallback } from 'react';
import {
  fetchCurrentUser,
  loginUser,
  registerUser,
  logout as logoutAction,
  updateUser as updateUserAction
} from './slices/authSlice';
import {
  fetchCart as fetchCartThunk,
  addToCart as addToCartThunk,
  updateQuantity as updateQuantityThunk,
  removeItem as removeItemThunk,
  clearCart as clearCartThunk,
  applyCoupon as applyCouponThunk,
  removeCoupon as removeCouponAction,
  resetCart
} from './slices/cartSlice';

export const useAppDispatch = () => useDispatch();
export const useAppSelector = useSelector;

export const useAuth = () => {
  const dispatch = useDispatch();
  const { user, token, loading, error } = useSelector((state) => state.auth);

  const login = useCallback(
    async (email, password) => {
      const resultAction = await dispatch(loginUser({ email, password }));
      if (loginUser.fulfilled.match(resultAction)) {
        return resultAction.payload;
      } else {
        throw new Error(resultAction.payload || 'Login failed');
      }
    },
    [dispatch]
  );

  const register = useCallback(
    async (userData) => {
      const resultAction = await dispatch(registerUser(userData));
      if (registerUser.fulfilled.match(resultAction)) {
        return resultAction.payload;
      } else {
        throw new Error(resultAction.payload || 'Registration failed');
      }
    },
    [dispatch]
  );

  const logout = useCallback(() => {
    dispatch(logoutAction());
    dispatch(resetCart());
  }, [dispatch]);

  const updateUser = useCallback(
    (updatedUser) => {
      dispatch(updateUserAction(updatedUser));
    },
    [dispatch]
  );

  return {
    user,
    token,
    loading,
    error,
    login,
    register,
    logout,
    updateUser,
    isAuthenticated: Boolean(token && user),
    isSuperAdmin: user?.role === 'super_admin',
    isShopAdmin: user?.role === 'shop_admin',
    isCustomer: user?.role === 'customer'
  };
};

export const useCart = () => {
  const dispatch = useDispatch();
  const { cart, loading, coupon, error } = useSelector((state) => state.cart);
  const { isAuthenticated } = useAuth();

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      dispatch(resetCart());
      return;
    }
    const resultAction = await dispatch(fetchCartThunk());
    if (fetchCartThunk.fulfilled.match(resultAction)) {
      return resultAction.payload;
    }
    return null;
  }, [dispatch, isAuthenticated]);

  const addToCart = useCallback(
    async (productId, variantId, quantity = 1) => {
      if (!isAuthenticated) {
        throw new Error('Please login to add items to your cart');
      }
      const resultAction = await dispatch(addToCartThunk({ productId, variantId, quantity }));
      if (addToCartThunk.fulfilled.match(resultAction)) {
        return { success: true, cart: resultAction.payload };
      } else {
        throw new Error(resultAction.payload || 'Failed to add item to cart');
      }
    },
    [dispatch, isAuthenticated]
  );

  const updateQuantity = useCallback(
    async (itemId, quantity) => {
      const resultAction = await dispatch(updateQuantityThunk({ itemId, quantity }));
      if (updateQuantityThunk.fulfilled.match(resultAction)) {
        return { success: true, cart: resultAction.payload };
      } else {
        throw new Error(resultAction.payload || 'Failed to update quantity');
      }
    },
    [dispatch]
  );

  const removeItem = useCallback(
    async (itemId) => {
      const resultAction = await dispatch(removeItemThunk(itemId));
      if (removeItemThunk.fulfilled.match(resultAction)) {
        return { success: true, cart: resultAction.payload };
      } else {
        throw new Error(resultAction.payload || 'Failed to remove item');
      }
    },
    [dispatch]
  );

  const clearCart = useCallback(async () => {
    const resultAction = await dispatch(clearCartThunk());
    if (clearCartThunk.fulfilled.match(resultAction)) {
      return { success: true };
    } else {
      throw new Error(resultAction.payload || 'Failed to clear cart');
    }
  }, [dispatch]);

  const applyCoupon = useCallback(
    async (code) => {
      const resultAction = await dispatch(applyCouponThunk(code));
      if (applyCouponThunk.fulfilled.match(resultAction)) {
        return { success: true, coupon: resultAction.payload };
      } else {
        throw new Error(resultAction.payload || 'Invalid coupon');
      }
    },
    [dispatch]
  );

  const removeCoupon = useCallback(() => {
    dispatch(removeCouponAction());
  }, [dispatch]);

  return {
    cart,
    loading,
    coupon,
    error,
    fetchCart,
    addToCart,
    updateQuantity,
    removeItem,
    clearCart,
    applyCoupon,
    removeCoupon,
    itemCount: cart?.totalItems || 0
  };
};
