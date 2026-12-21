import { Button, Input, Overlay, Text } from '@rneui/themed';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

type NewCustomerModalProps = {
    isVisible: boolean;
    onAccept: (name: string, description: string | null) => void;
    onDismiss: () => void;
};

export function NewCustomerModal({ isVisible, onAccept, onDismiss }: NewCustomerModalProps) {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');

    const canAccept = !!name.trim();

    function dismiss() {
        setName('');
        setDescription('');
        onDismiss();
    }

    function accept() {
        if (!canAccept) return;
        onAccept(name.trim(), description.trim() || null);
        dismiss();
    }

    return (
        <Overlay isVisible={isVisible} onBackdropPress={dismiss} overlayStyle={styles.overlay}>
            <Text h4 style={styles.title}>
                New Customer
            </Text>
            <Input placeholder="customer name" value={name} onChangeText={setName} />
            <Input
                style={styles.description}
                placeholder="description"
                value={description}
                onChangeText={setDescription}
                multiline
            />
            <View style={styles.actions}>
                <Button title="Cancel" type="clear" onPress={dismiss} />
                <Button title="Accept" disabled={!canAccept} onPress={accept} />
            </View>
        </Overlay>
    );
}

const styles = StyleSheet.create({
    overlay: {
        width: '90%'
    },
    title: {
        marginBottom: 8
    },
    actions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 8,
        marginTop: 8
    },
    description: {
        height: 60
    }
});
