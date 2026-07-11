import { useEffect, useState } from "react";
import { useChatStore } from "../store/useChatStore.js";
import { useAuthStore } from "../store/useAuthStore.js";
import SidebarSkeleton from "./skeletons/SidebarSkeleton";
import { Search, Users } from "lucide-react";

const Sidebar = () => {
  const { getUsers, users, selectedUser, setSelectedUser, isUsersLoading } =
    useChatStore();
  const { authUser } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    getUsers();
    // Poll for online status every 30 seconds
    const interval = setInterval(getUsers, 30000);
    return () => clearInterval(interval);
  }, [getUsers]);

  const filteredUsers = users.filter((user) =>
    user.fullName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const onlineCount = users.filter((u) => u.isOnline).length;

  if (isUsersLoading) return <SidebarSkeleton />;

  return (
    <aside className="h-full w-20 lg:w-80 border-r border-gray-200 flex flex-col bg-white">
      {/* Header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users className="size-5 text-gray-600" />
            <span className="font-semibold text-gray-800 hidden lg:block">Contacts</span>
          </div>
          <span className="hidden lg:block text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
            {onlineCount} online
          </span>
        </div>

        {/* Search */}
        <div className="hidden lg:flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2">
          <Search className="size-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search contacts..."
            className="bg-transparent text-sm w-full outline-none text-gray-700 placeholder-gray-400"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* User List */}
      <div className="overflow-y-auto flex-1 py-2">
        {filteredUsers.map((user) => (
          <button
            key={user._id}
            onClick={() => setSelectedUser(user)}
            className={`
              w-full px-4 py-3 flex items-center gap-3 transition-all duration-200
              hover:bg-gray-50
              ${selectedUser?._id === user._id ? "bg-blue-50 border-r-2 border-blue-500" : ""}
            `}
          >
            <div className="relative mx-auto lg:mx-0 flex-shrink-0">
              <img
                src={user.profilePic || "/avatar.png"}
                alt={user.fullName}
                className="size-11 object-cover rounded-full"
              />
              {user.isOnline && (
                <span className="absolute bottom-0 right-0 size-3 bg-green-500 rounded-full ring-2 ring-white" />
              )}
            </div>

            <div className="hidden lg:block text-left min-w-0 flex-1">
              <div className="font-medium text-sm text-gray-800 truncate">
                {user.fullName}
              </div>
              <div className="text-xs text-gray-400 flex items-center gap-1">
                {user.isOnline ? (
                  <>
                    <span className="size-1.5 bg-green-500 rounded-full inline-block"></span>
                    Online
                  </>
                ) : (
                  "Offline"
                )}
              </div>
            </div>
          </button>
        ))}

        {filteredUsers.length === 0 && (
          <div className="text-center text-gray-400 py-8 text-sm">
            No contacts found
          </div>
        )}
      </div>
    </aside>
  );
};
export default Sidebar;