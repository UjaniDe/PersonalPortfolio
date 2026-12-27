// Experience and Projects are seen through one round glass that stays on the screen while their words scroll by.
// lib/stage/lens.js draws what is in it.
export default function Lens({ children }) {
  return (
    <div className="lens">
      <canvas className="eye" aria-hidden="true" />
      {children}
    </div>
  );
}
