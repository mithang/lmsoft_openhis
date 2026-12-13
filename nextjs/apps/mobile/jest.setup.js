// RNTL 14 tự đăng ký matcher khi import package (dist/index.js require
// ./matchers/extend-expect) — subpath '@testing-library/react-native/extend-expect'
// không còn tồn tại nên KHÔNG import riêng nữa.

// Mock expo-secure-store: test không chạm SecureStore thật của máy.
jest.mock('expo-secure-store', () => {
  const store = new Map();
  return {
    getItemAsync: jest.fn((key) => Promise.resolve(store.has(key) ? store.get(key) : null)),
    setItemAsync: jest.fn((key, value) => {
      store.set(key, value);
      return Promise.resolve();
    }),
    deleteItemAsync: jest.fn((key) => {
      store.delete(key);
      return Promise.resolve();
    }),
    __store: store,
  };
});
