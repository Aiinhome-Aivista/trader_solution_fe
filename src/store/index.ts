import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { useDispatch, useSelector, type TypedUseSelectorHook } from 'react-redux'

export interface AuthUser {
  id: number
  email: string
  name: string
}

/** Session state. The access token is held in memory by `lib/api`; `ready` flips once the startup refresh settles. */
const authSlice = createSlice({
  name: 'auth',
  initialState: { user: null as AuthUser | null, ready: false },
  reducers: {
    signedIn(state, action: PayloadAction<AuthUser>) {
      state.user = action.payload
      state.ready = true
    },
    signedOut(state) {
      state.user = null
      state.ready = true
    },
  },
})

const uiSlice = createSlice({
  name: 'ui',
  initialState: { sidebarCollapsed: false, watchlist: ['AAA', 'GLF', 'DLT'] as string[] },
  reducers: {
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed
    },
    toggleWatch(state, action: PayloadAction<string>) {
      const i = state.watchlist.indexOf(action.payload)
      if (i >= 0) state.watchlist.splice(i, 1)
      else state.watchlist.push(action.payload)
    },
  },
})

export const { signedIn, signedOut } = authSlice.actions
export const { toggleSidebar, toggleWatch } = uiSlice.actions

export const store = configureStore({
  reducer: { auth: authSlice.reducer, ui: uiSlice.reducer },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
export const useAppDispatch: () => AppDispatch = useDispatch
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector
