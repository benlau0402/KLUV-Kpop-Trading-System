import React, { useContext } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Modal from 'react-native-modal';
import { ModalContext } from './ModalContext';

const MessageModal = () => {
  const { modalVisible, message, hideModal } = useContext(ModalContext);

  const renderButtons = () => {
    if (message?.buttons?.length > 0) {
      return (
        <View style={styles.buttonRow}>
          {message.buttons.map((btn, idx) => (
            <TouchableOpacity
              key={idx}
              onPress={async () => {
                hideModal();
                if (btn.onPress) setTimeout(() => btn.onPress(), 200);
              }}
              style={[
                styles.modalButton,
                btn.style === 'destructive' && { backgroundColor: '#D91F1F' },
                btn.style === 'cancel' && { backgroundColor: '#AAA' },
              ]}
            >
              <Text style={styles.modalButtonText}>{btn.text || 'OK'}</Text>
            </TouchableOpacity>
          ))}
        </View>
      );
    }
    // Default single button with onClose support (handled in provider)
    return (
      <TouchableOpacity
        onPress={async () => {
          hideModal();
          if (message?.onClose) setTimeout(() => message.onClose(), 200);
        }}
        style={styles.modalButton}
      >
        <Text style={styles.modalButtonText}>OK</Text>
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      isVisible={modalVisible}
      backdropColor="#000000"   // match your theme
      backdropOpacity={0.5}     // constant, won’t “multiply”
      statusBarTranslucent
      useNativeDriver
      hideModalContentWhileAnimating
      onBackdropPress={() => {
        hideModal();
        if (message?.onClose) setTimeout(() => message.onClose(), 200);
      }}
    >
      <View style={styles.modalContent}>
        {!!message?.title && <Text style={styles.modalTitle}>{message?.title}</Text>}
        <Text style={styles.modalMessage}>{message?.body}</Text>
        {renderButtons()}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContent: {
    backgroundColor: '#ffe6ed', // background pink
    padding: 28,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#4e3aaf',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 22,
    fontFamily: 'Unbounded-Bold',
    color: '#4e3aaf',
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: 1.1,
  },
  modalMessage: {
    fontSize: 16,
    color: '#b08dfc',
    fontFamily: 'Inter-SemiBold',
    marginBottom: 28,
    textAlign: 'center',
    letterSpacing: 0.8,
    fontWeight: '700',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    width: '100%',
    gap: 10,
  },
  modalButton: {
    backgroundColor: '#4e3aaf',
    borderRadius: 60,
    paddingVertical: 12,
    paddingHorizontal: 38,
    shadowColor: '#b08dfc',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 5,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  modalButtonText: {
    color: '#ffe6ed',
    fontSize: 17,
    fontFamily: 'Inter-SemiBold',
    textAlign: 'center',
    letterSpacing: 1,
    fontWeight: '700',
  },
});

export default MessageModal;