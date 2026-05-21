import React, { createContext, useReducer } from 'react';

export const Store = createContext();

const initialState = {
  userInfo: localStorage.getItem('userInfo')
    ? JSON.parse(localStorage.getItem('userInfo'))
    : null,
  cart: {
    cartItems: localStorage.getItem('cartItems')
      ? JSON.parse(localStorage.getItem('cartItems'))
      : [],
    shippingAddress: localStorage.getItem('shippingAddress')
      ? JSON.parse(localStorage.getItem('shippingAddress'))
      : {},
    paymentMethod: localStorage.getItem('paymentMethod') || '',
  },
  // Wishlist is fetched from server on sign-in; this holds a local mirror
  // so the heart icon shows the correct state without re-fetching every time.
  wishlistIds: localStorage.getItem('wishlistIds')
    ? JSON.parse(localStorage.getItem('wishlistIds'))
    : [],
};

function reducer(state, action) {
  switch (action.type) {
    // ── AUTH ──────────────────────────────────────────────────────────────────
    case 'USER_SIGNIN':
      return { ...state, userInfo: action.payload };
    case 'USER_SIGNOUT':
      return {
        ...state,
        userInfo: null,
        wishlistIds: [],
        cart: { cartItems: [], shippingAddress: {}, paymentMethod: '' },
      };

    // ── CART ──────────────────────────────────────────────────────────────────
    case 'CART_ADD_ITEM': {
      const newItem = action.payload;
      const existItem = state.cart.cartItems.find((item) => item._id === newItem._id);
      const cartItems = existItem
        ? state.cart.cartItems.map((item) => (item._id === existItem._id ? newItem : item))
        : [...state.cart.cartItems, newItem];
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
      return { ...state, cart: { ...state.cart, cartItems } };
    }
    case 'CART_REMOVE_ITEM': {
      const cartItems = state.cart.cartItems.filter((item) => item._id !== action.payload._id);
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
      return { ...state, cart: { ...state.cart, cartItems } };
    }
    case 'CART_CLEAR':
      localStorage.removeItem('cartItems');
      return { ...state, cart: { ...state.cart, cartItems: [] } };
    case 'CART_SAVE_SHIPPING_ADDRESS':
      localStorage.setItem('shippingAddress', JSON.stringify(action.payload));
      return { ...state, cart: { ...state.cart, shippingAddress: action.payload } };
    case 'CART_SAVE_PAYMENT_METHOD':
      localStorage.setItem('paymentMethod', action.payload);
      return { ...state, cart: { ...state.cart, paymentMethod: action.payload } };

    // ── WISHLIST ──────────────────────────────────────────────────────────────
    // Sync the full wishlist ID array from server (called after sign-in or fetch)
    case 'WISHLIST_SYNC': {
      const ids = action.payload; // array of product _id strings
      localStorage.setItem('wishlistIds', JSON.stringify(ids));
      return { ...state, wishlistIds: ids };
    }
    // Toggle a single product ID locally (optimistic update)
    case 'WISHLIST_TOGGLE': {
      const productId = action.payload;
      const exists = state.wishlistIds.includes(productId);
      const wishlistIds = exists
        ? state.wishlistIds.filter((id) => id !== productId)
        : [...state.wishlistIds, productId];
      localStorage.setItem('wishlistIds', JSON.stringify(wishlistIds));
      return { ...state, wishlistIds };
    }

    default:
      return state;
  }
}

export function StoreProvider(props) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const value = { state, dispatch };
  return <Store.Provider value={value}>{props.children}</Store.Provider>;
}
