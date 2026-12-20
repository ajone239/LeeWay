import { radius } from '@/constants/theme';
import type { Customer } from '@leeway/common';
import { ListItem } from '@rneui/themed';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

type CustomerSelectProps = {
    customers: Customer[];
    selectedId?: string;
    onSelect: (customer: Customer) => void;
    placeholder?: string;
};

export function CustomerSelect({
    customers,
    selectedId,
    onSelect,
    placeholder = 'Select customer'
}: CustomerSelectProps) {
    const [open, setOpen] = useState(false);
    const selected = customers.find((c) => c.id === selectedId);

    function select(customer: Customer) {
        onSelect(customer);
        setOpen(false);
    }

    return (
        <View style={styles.container}>
            <ListItem.Accordion
                bottomDivider
                isExpanded={open}
                onPress={() => setOpen((o) => !o)}
                content={
                    <ListItem.Content>
                        <ListItem.Title>{selected?.name ?? placeholder}</ListItem.Title>
                    </ListItem.Content>
                }
            >
                {customers.map((c) => (
                    <ListItem key={c.id} bottomDivider onPress={() => select(c)}>
                        <ListItem.Content>
                            <ListItem.Title>{c.name}</ListItem.Title>
                        </ListItem.Content>
                        <ListItem.CheckBox
                            checked={c.id === selectedId}
                            onPress={() => select(c)}
                        />
                    </ListItem>
                ))}
            </ListItem.Accordion>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        borderRadius: radius.sm,
        overflow: 'hidden'
    }
});
