import { useMemo, useCallback } from "react";

export function useGameAudio() {
    // Audio Resources
    const sounds = useMemo(() => ({
        moveSelf: new Audio('/move-self.mp3'),
        moveOpponent: new Audio('/move-opponent.mp3'),
        premove: new Audio('/premove.mp3'),
        illegal: new Audio('/illegal.mp3'),
        notify: new Audio('/notify.mp3'),
        gameStart: new Audio('/game-start.mp3'),
        gameEnd: new Audio('/game-end.mp3'),
        capture: new Audio('/capture.mp3'),
        castle: new Audio('/castle.mp3'),
        check: new Audio('/move-check.mp3'),
    }), []);

    const playSound = useCallback((type) => {
        try {
            const audio = sounds[type];
            if (audio) {
                audio.currentTime = 0;
                audio.play().catch(e => console.warn(`Audio play failed for ${type}`, e));
            }
        } catch (e) {
            console.warn("Audio setup failed for type " + type, e);
        }
    }, [sounds]);

    const getMoveSound = useCallback((move, isSelf) => {
        // Priority: Check > Castle > Capture > Move
        const isCheck = move.san.includes("+") || move.san.includes("#");
        const isCapture = move.flags.includes("c") || move.flags.includes("e"); // c=standard, e=en passant
        const isCastle = move.flags.includes("k") || move.flags.includes("q");

        if (isCheck) return 'check';
        if (isCastle) return 'castle';
        if (isCapture) return 'capture';
        return isSelf ? 'moveSelf' : 'moveOpponent';
    }, []);

    const safePlaySound = useCallback(() => {
        playSound('moveSelf');
    }, [playSound]);

    return {
        playSound,
        getMoveSound,
        safePlaySound
    };
}
