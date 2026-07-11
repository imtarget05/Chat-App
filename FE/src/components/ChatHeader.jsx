import { ArrowLeft, MoreVertical, Phone, Video } from "lucide-react";
import { useChatStore } from "../store/useChatStore";

const ChatHeader = () => {
  const { selectedUser, setSelectedUser } = useChatStore();

  return (
    <div className="px-4 py-3 border-b border-gray-200 bg-white flex items-center justify-between">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setSelectedUser(null)}
          className="lg:hidden p-1 hover:bg-gray-100 rounded-full transition"
        >
          <ArrowLeft className="size-5 text-gray-600" />
        </button>

        <div className="relative">
          <img
            src={selectedUser.profilePic || "/avatar.png"}
            alt={selectedUser.fullName}
            className="size-10 rounded-full object-cover"
          />
          {selectedUser.isOnline && (
            <span className="absolute bottom-0 right-0 size-2.5 bg-green-500 rounded-full ring-2 ring-white" />
          )}
        </div>

        <div>
          <h3 className="font-semibold text-sm text-gray-800">
            {selectedUser.fullName}
          </h3>
          <p className="text-xs text-gray-400">
            {selectedUser.isOnline ? (
              <span className="text-green-500">Active now</span>
            ) : (
              "Offline"
            )}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <button className="p-2 hover:bg-gray-100 rounded-full transition">
          <Phone className="size-4 text-gray-500" />
        </button>
        <button className="p-2 hover:bg-gray-100 rounded-full transition">
          <Video className="size-4 text-gray-500" />
        </button>
        <button className="p-2 hover:bg-gray-100 rounded-full transition">
          <MoreVertical className="size-4 text-gray-500" />
        </button>
      </div>
    </div>
  );
};
export default ChatHeader;