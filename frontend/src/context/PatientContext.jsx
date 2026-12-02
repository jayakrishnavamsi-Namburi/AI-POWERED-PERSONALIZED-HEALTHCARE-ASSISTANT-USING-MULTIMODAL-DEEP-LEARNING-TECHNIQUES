import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
  getFamily,
  switchProfile as apiSwitchProfile,
  addFamilyMember as apiAddMember,
  updateFamilyMember as apiUpdateMember,
  deleteFamilyMember as apiDeleteMember,
} from "../services/familyService";
import { useAuth } from "./AuthContext";

const PatientContext = createContext();

export const PatientProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [family, setFamily] = useState(null);
  const [members, setMembers] = useState([]);
  const [activePatient, setActivePatient] = useState(null);
  const [activePatientId, setActivePatientId] = useState(() => localStorage.getItem("activePatientId") || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchFamilyData = useCallback(async () => {
    if (!isAuthenticated) {
      setFamily(null);
      setMembers([]);
      setActivePatient(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await getFamily();
      if (res.success) {
        setFamily(res.family);
        const memberList = res.members || [];
        setMembers(memberList);

        const currentActiveId = res.activePatientId || localStorage.getItem("activePatientId");
        let active = memberList.find((m) => m._id === currentActiveId);

        if (!active && memberList.length > 0) {
          active = memberList.find((m) => m.isSelf) || memberList[0];
        }

        if (active) {
          setActivePatient(active);
          setActivePatientId(active._id);
          localStorage.setItem("activePatientId", active._id);
        }
      }
    } catch (err) {
      console.error("Failed to load family/patient context:", err);
      setError(err?.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchFamilyData();
  }, [fetchFamilyData]);

  const switchActivePatient = async (patientId) => {
    if (!patientId || patientId === activePatientId) return;
    try {
      setLoading(true);
      const res = await apiSwitchProfile(patientId);
      if (res.success) {
        setActivePatient(res.activePatient);
        setActivePatientId(res.activePatient._id);
        localStorage.setItem("activePatientId", res.activePatient._id);
        return res.activePatient;
      }
    } catch (err) {
      console.error("Error switching profile:", err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const addMember = async (memberData) => {
    try {
      setLoading(true);
      const res = await apiAddMember(memberData);
      if (res.success) {
        await fetchFamilyData();
        return res.member;
      }
    } catch (err) {
      console.error("Error adding family member:", err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateMember = async (memberId, memberData) => {
    try {
      setLoading(true);
      const res = await apiUpdateMember(memberId, memberData);
      if (res.success) {
        await fetchFamilyData();
        return res.member;
      }
    } catch (err) {
      console.error("Error updating member:", err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteMember = async (memberId) => {
    try {
      setLoading(true);
      const res = await apiDeleteMember(memberId);
      if (res.success) {
        await fetchFamilyData();
        return res;
      }
    } catch (err) {
      console.error("Error deleting member:", err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return (
    <PatientContext.Provider
      value={{
        family,
        members,
        activePatient,
        activePatientId,
        loading,
        error,
        refreshFamily: fetchFamilyData,
        switchActivePatient,
        addMember,
        updateMember,
        deleteMember,
      }}
    >
      {children}
    </PatientContext.Provider>
  );
};

export const usePatient = () => useContext(PatientContext);
