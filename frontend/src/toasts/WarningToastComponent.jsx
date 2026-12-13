import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const WarningToastComponent = () => {
  return (
    <div>
      <ToastContainer
        position="top-center"
        className="max-sm:top-auto! max-sm:bottom-[env(safe-area-inset-bottom)]!"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="dark"
        transitionBounce
      />
    </div>
  );
};

export default WarningToastComponent;
