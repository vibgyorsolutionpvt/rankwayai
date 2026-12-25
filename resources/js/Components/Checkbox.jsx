export default function Checkbox({ className = '', ...props }) {
    return (
        <input
            {...props}
            type="checkbox"
            className={
                'rounded border-line text-[var(--check)] shadow-none focus:ring-[var(--check-ring)] ' +
                className
            }
        />
    );
}
