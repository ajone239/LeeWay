import { makeStyles } from '@rneui/themed';

export const useCommonStyles = makeStyles((theme) => ({
    screen: {
        flex: 1,
        backgroundColor: theme.colors.background
    },
    errorText: {
        color: theme.colors.error
    },
    inputIcon: {
        color: theme.colors.grey2
    }
}));
