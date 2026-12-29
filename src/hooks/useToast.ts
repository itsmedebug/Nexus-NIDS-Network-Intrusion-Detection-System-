// NEXUS NIDS - Toast Hook

import React, { createContext, useContext, useReducer, type ReactNode, type Dispatch } from 'react';
import type { ToastProps } from '../components/ui/Toast';

interface ToastState {
  toasts: ToastProps[];
}

type ToastAction =
  | { type: 'ADD_TOAST'; payload: ToastProps }
  | { type: 'REMOVE_TOAST'; payload: string }
  | { type: 'CLEAR_TOASTS' };

const initialState: ToastState = {
  toasts: [],
};

function toastReducer(state: ToastState, action: ToastAction): ToastState {
  switch (action.type) {
    case 'ADD_TOAST':
      return { ...state, toasts: [...state.toasts, action.payload] };
    case 'REMOVE_TOAST':
      return { ...state, toasts: state.toasts.filter(t => t.id !== action.payload) };
    case 'CLEAR_TOASTS':
      return { ...state, toasts: [] };
    default:
      return state;
  }
}

interface ToastContextType {
  state: ToastState;
  dispatch: Dispatch<ToastAction>;
  toast: (props: Omit<ToastProps, 'id'>) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(toastReducer, initialState);

  const toast = (props: Omit<ToastProps, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    dispatch({ type: 'ADD_TOAST', payload: { ...props, id } });
    return id;
  };

  const dismiss = (id: string) => {
    dispatch({ type: 'REMOVE_TOAST', payload: id });
  };

  const value = { state, dispatch, toast, dismiss };

  return React.createElement(ToastContext.Provider, { value }, children);
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

// Convenience functions
export function useToastHelpers() {
  const { toast, dismiss } = useToast();

  const success = (title: string, description?: string) =>
    toast({ variant: 'success', title, description });

  const error = (title: string, description?: string) =>
    toast({ variant: 'error', title, description });

  const warning = (title: string, description?: string) =>
    toast({ variant: 'warning', title, description });

  const info = (title: string, description?: string) =>
    toast({ variant: 'info', title, description });

  return { toast, dismiss, success, error, warning, info };
}