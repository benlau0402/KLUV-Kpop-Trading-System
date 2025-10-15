import React, { createContext, useRef, useState } from 'react';

// Create the context
export const ModalContext = createContext();

// ModalProvider component to wrap the app and provide context
export const ModalProvider = ({ children }) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [message, setMessage] = useState({ title: '', body: '', buttons: undefined });
  const onCloseRef = useRef(null);
  const reopenTimer = useRef(null);

  // Function to hide the modal and run onClose if provided
  const hideModal = () => {
    // Clear any scheduled reopen
    if (reopenTimer.current) {
      clearTimeout(reopenTimer.current);
      reopenTimer.current = null;
    }
    setModalVisible(false);

    if (onCloseRef.current) {
      // Run after modal is hidden for a better UX
      setTimeout(() => {
        onCloseRef.current?.();
        onCloseRef.current = null;
      }, 200);
    }
  };

  // Function to show the modal with a specific message and optional buttons/onClose
  // NO STACKING: if it's already visible, just replace the content.
  const showModal = (msg) => {
    setMessage({
      title: msg?.title || '',
      body: msg?.body || '',
      buttons: msg?.buttons || undefined,
    });
    onCloseRef.current = typeof msg?.onClose === 'function' ? msg.onClose : null;

    if (modalVisible) {
      // Already open -> only update the content; do NOT open another layer
      return;
    }
    setModalVisible(true);
  };

  // If you prefer to re-trigger the "open" animation every time, use this instead:
  // const showModal = (msg) => {
  //   setMessage({
  //     title: msg?.title || '',
  //     body: msg?.body || '',
  //     buttons: msg?.buttons || undefined,
  //   });
  //   onCloseRef.current = typeof msg?.onClose === 'function' ? msg.onClose : null;
  //   if (reopenTimer.current) clearTimeout(reopenTimer.current);
  //   setModalVisible(false);
  //   reopenTimer.current = setTimeout(() => {
  //     setModalVisible(true);
  //     reopenTimer.current = null;
  //   }, 30);
  // };

  return (
    <ModalContext.Provider value={{ modalVisible, message, showModal, hideModal }}>
      {children}
    </ModalContext.Provider>
  );
};