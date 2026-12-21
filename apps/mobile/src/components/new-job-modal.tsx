import { CustomerSelect } from '@/components/customer-select';
import { useJobsStore, type IddJobInsert } from '@/store/job-store';
import { useUserStore } from '@/store/user-store';
import { Button, Input, Overlay, Text } from '@rneui/themed';
import * as Crypto from 'expo-crypto';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

type NewJobModalProps = {
    isVisible: boolean;
    onAccept: (newJob: IddJobInsert) => void;
    onDismiss: () => void;
};

export function NewJobModal({ isVisible, onAccept, onDismiss }: NewJobModalProps) {
    const customers = useUserStore((s) => s.customers);
    const profile = useUserStore((s) => s.profile);
    const org = useUserStore((s) => s.org);
    const flushing = useJobsStore((s) => s.flushing);

    const [customerId, setCustomerId] = useState<string>();
    const [address, setAddress] = useState('');
    const [description, setDescription] = useState('');

    const canAccept =
        !!customerId && !!address.trim() && !!description.trim() && !!profile && !!org;

    function dismiss() {
        setCustomerId(undefined);
        setAddress('');
        setDescription('');
        onDismiss();
    }

    function accept() {
        if (!customerId || !profile || !org || !canAccept) return;

        const job: IddJobInsert = {
            id: Crypto.randomUUID(),
            state: 'new',
            org_id: org.id,
            created_by: profile.id,
            customer_id: customerId,
            client_address: address.trim(),
            description: description.trim()
        };

        onAccept(job);
        dismiss();
    }

    return (
        <Overlay isVisible={isVisible} onBackdropPress={dismiss} overlayStyle={styles.overlay}>
            <Text h4 style={styles.title}>
                New Job
            </Text>
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                <CustomerSelect
                    customers={customers}
                    selectedId={customerId}
                    onSelect={(c) => setCustomerId(c.id)}
                />
                <Input placeholder="job address" value={address} onChangeText={setAddress} />
                <Input
                    style={styles.description}
                    placeholder="description"
                    value={description}
                    onChangeText={setDescription}
                    multiline
                />
            </ScrollView>
            <View style={styles.actions}>
                <Button title="Cancel" type="clear" onPress={dismiss} />
                <Button title="Accept" disabled={!canAccept} loading={flushing} onPress={accept} />
            </View>
        </Overlay>
    );
}

const styles = StyleSheet.create({
    overlay: {
        width: '90%',
        maxHeight: '80%'
    },
    content: {
        gap: 8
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
        height: 60,
    }
});
