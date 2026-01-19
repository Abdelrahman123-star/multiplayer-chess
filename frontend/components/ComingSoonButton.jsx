import "../css/common.css";
import "../css/components.css";

export default function ComingSoonButton({ label }) {
    function handleClick() {
        console.log(`🚧 ${label} — Coming soon`);
    }

    return (
        <button
            onClick={handleClick}
            className="coming-soon-btn"
            disabled
        >
            {label}
        </button>
    );
}

// export default function ComingSoonButton({ label }) {
//   return (
//     <button
//       disabled
//       className="secondary"
//       onClick={() => console.log(`🚧 ${label} coming soon`)}
//     >
//       {label}
//     </button>
//   );
// }

