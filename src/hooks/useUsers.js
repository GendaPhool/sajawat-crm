import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";

export function useUsers() {
  const [users, setUsers] = useState([]);
  useEffect(() => {
    base44.entities.User.list().then(setUsers).catch(() => setUsers([]));
  }, []);
  return users;
}