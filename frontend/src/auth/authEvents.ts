type UnauthorizedListener = () => void;

const unauthorizedListeners =
    new Set<UnauthorizedListener>();

export const authEvents = {
    subscribe(
        listener: UnauthorizedListener
    ): () => void {
        unauthorizedListeners.add(listener);

        return () => {
            unauthorizedListeners.delete(listener);
        };
    },

    unauthorized(): void {
        unauthorizedListeners.forEach(listener => {
            listener();
        });
    }
};