import { useJobsStore, type IddTaskInsert } from '@/store/job-store';
import { useUserStore } from '@/store/user-store';
import { Button, Input, Overlay, Text } from '@rneui/themed';
import * as Crypto from 'expo-crypto';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

type NewTaskModalProps = {
    isVisible: boolean;
    jobId: string;
    onAccept: (newTask: IddTaskInsert) => void;
    onDismiss: () => void;
};

export function NewTaskModal({ isVisible, jobId, onAccept, onDismiss }: NewTaskModalProps) {
    const profile = useUserStore((s) => s.profile);
    const flushing = useJobsStore((s) => s.flushing);

    const [description, setDescription] = useState('');

    const canAccept = !!description.trim() && !!profile;

    function dismiss() {
        setDescription('');
        onDismiss();
    }

    function accept() {
        if (!profile || !canAccept) return;

        const task: IddTaskInsert = {
            id: Crypto.randomUUID(),
            created_at: new Date().toISOString(),
            job_id: jobId,
            created_by: profile.id,
            description: description.trim()
        };

        onAccept(task);
        dismiss();
    }

    return (
        <Overlay isVisible={isVisible} onBackdropPress={dismiss} overlayStyle={styles.overlay}>
            <Text h4 style={styles.title}>
                New Task
            </Text>
            <Input
                style={styles.description}
                placeholder="description"
                value={description}
                onChangeText={setDescription}
                multiline
            />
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
