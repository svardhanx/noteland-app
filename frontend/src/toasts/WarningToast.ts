import { toast, type Id, type ToastContent } from "react-toastify";

const notify = (warning: ToastContent): Id => toast.warn(warning);

export default notify;
