export default function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center space-x-2">
      <style>
        {`
        @keyframes pulse-delay {
          0%, 100% {
            transform: scaleY(1);
            opacity: 1;
          }
          50% {
            transform: scaleY(0.5);
            opacity: 0.7;
          }
        }
        .animate-pulse-delay {
          animation: pulse-delay 1.2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        `}
      </style>
      <div className="h-12 w-3 rounded-full bg-primary animate-pulse-delay" style={{ animationDelay: '-0.3s' }}></div>
      <div className="h-12 w-3 rounded-full bg-primary animate-pulse-delay" style={{ animationDelay: '-0.15s' }}></div>
      <div className="h-12 w-3 rounded-full bg-primary animate-pulse-delay"></div>
    </div>
  );
}
